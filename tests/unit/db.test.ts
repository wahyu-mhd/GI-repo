import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContext } from '@/lib/auth'

type MockQuery = Record<string, ReturnType<typeof vi.fn>>

function makeQuery(result: unknown): MockQuery {
  const query = {} as MockQuery
  query.select = vi.fn(() => query)
  query.eq = vi.fn(() => query)
  query.in = vi.fn(() => query)
  query.order = vi.fn(() => query)
  query.insert = vi.fn(() => query)
  query.update = vi.fn(() => query)
  query.delete = vi.fn(() => query)
  query.single = vi.fn(async () => result)
  query.maybeSingle = vi.fn(async () => result)
  query.then = vi.fn((resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
    Promise.resolve(result).then(resolve, reject)
  )
  return query
}

const mocks = vi.hoisted(() => ({
  getAuthContext: vi.fn(),
  createSupabaseAdminClient: vi.fn(),
  requireTeacherOrSuperuser: vi.fn(),
  requireCourseAccess: vi.fn(),
  requireSuperuser: vi.fn(),
  client: { from: vi.fn() },
}))

vi.mock('@/lib/auth', () => ({ getAuthContext: mocks.getAuthContext }))
vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: mocks.createSupabaseAdminClient,
}))
vi.mock('@/lib/permissions', () => ({
  requireTeacherOrSuperuser: mocks.requireTeacherOrSuperuser,
  requireCourseAccess: mocks.requireCourseAccess,
  requireSuperuser: mocks.requireSuperuser,
}))

import { GET as getCourses, POST as createCourse } from '@/app/api/courses/route'
import { PUT as updateCourse } from '@/app/api/courses/[courseId]/route'
import { DELETE as deleteCourse } from '@/app/api/superuser/courses/[courseId]/route'
import {
  addLesson,
  addModule,
  getLessonsByCourseFile,
} from '@/lib/moduleLessonFileStore'

const teacher: AuthContext = {
  user: { id: 'teacher-a', email: 'teacher@example.com' },
  profile: { id: 'teacher-a', displayName: 'Teacher A', role: 'teacher', canManageStudents: true },
}

function useQueries(...entries: [string, MockQuery][]) {
  const queues = new Map<string, MockQuery[]>()
  for (const [table, query] of entries) {
    queues.set(table, [...(queues.get(table) ?? []), query])
  }
  mocks.client.from.mockImplementation((table: string) => queues.get(table)?.shift())
  mocks.createSupabaseAdminClient.mockReturnValue(mocks.client)
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.requireTeacherOrSuperuser.mockResolvedValue({ context: teacher, response: null })
  mocks.requireCourseAccess.mockResolvedValue(null)
  mocks.requireSuperuser.mockResolvedValue({ context: { ...teacher, profile: { ...teacher.profile, role: 'superuser' } }, response: null })
})

describe('Supabase-backed course operations', () => {
  it('creates and maps a course through the current API', async () => {
    const row = {
      id: 'course-new',
      title: 'Science',
      description: 'Matter and energy',
      teacher_id: teacher.user.id,
      teacher_name: 'Teacher A',
      stage: 'junior',
      grade: '7',
      subject: 'science',
      created_at: '2026-12-09T00:00:00.000Z',
    }
    const query = makeQuery({ data: row, error: null })
    useQueries(['courses', query])

    const response = await createCourse(new Request('http://localhost/api/courses', {
      method: 'POST',
      body: JSON.stringify({
        title: row.title,
        description: row.description,
        teacherId: teacher.user.id,
        teacherName: row.teacher_name,
        stage: row.stage,
        grade: 7,
        subject: row.subject,
      }),
    }))

    expect(response.status).toBe(201)
    await expect(response.json()).resolves.toMatchObject({ id: row.id, title: row.title, grade: '7' })
    expect(query.insert).toHaveBeenCalledWith(expect.objectContaining({ teacher_id: teacher.user.id }))
  })

  it('filters the course list to teacher-owned and assigned courses', async () => {
    mocks.getAuthContext.mockResolvedValue(teacher)
    const coursesQuery = makeQuery({
      data: [
        { id: 'owned', title: 'Owned', description: '', teacher_id: teacher.user.id, teacher_name: 'Teacher A', stage: 'junior', grade: '7', subject: 'science', created_at: '2026-12-09' },
        { id: 'assigned', title: 'Assigned', description: '', teacher_id: 'teacher-b', teacher_name: 'Teacher B', stage: 'senior', grade: '10', subject: 'math', created_at: '2026-12-08' },
        { id: 'private', title: 'Private', description: '', teacher_id: 'teacher-c', teacher_name: 'Teacher C', stage: 'elementary', grade: '4', subject: 'art', created_at: '2026-12-07' },
      ],
      error: null,
    })
    const assignmentsQuery = makeQuery({ data: [{ course_id: 'assigned' }], error: null })
    useQueries(['courses', coursesQuery], ['course_teachers', assignmentsQuery])

    const response = await getCourses()
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.map((course: { id: string }) => course.id)).toEqual(['owned', 'assigned'])
    expect(assignmentsQuery.eq).toHaveBeenCalledWith('teacher_id', teacher.user.id)
  })

  it('updates and deletes courses through Supabase operations', async () => {
    const updatedRow = {
      id: 'course-1', title: 'Updated', description: 'Updated description', teacher_id: teacher.user.id,
      teacher_name: 'Teacher A', stage: 'senior', grade: '8', subject: 'science', created_at: '2026-12-09',
    }
    const updateQuery = makeQuery({ data: updatedRow, error: null })
    useQueries(['courses', updateQuery])
    const updateResponse = await updateCourse(
      new Request('http://localhost/api/courses/course-1', { method: 'PUT', body: JSON.stringify({ title: 'Updated', grade: 8, stage: 'senior' }) }),
      { params: Promise.resolve({ courseId: 'course-1' }) },
    )
    expect(updateResponse.status).toBe(200)
    expect(updateQuery.update).toHaveBeenCalledWith({ title: 'Updated', grade: '8', stage: 'senior' })

    const deleteQuery = makeQuery({ error: null })
    useQueries(['courses', deleteQuery])
    const deleteResponse = await deleteCourse(new Request('http://localhost/api/superuser/courses/course-1'), { params: Promise.resolve({ courseId: 'course-1' }) })
    expect(deleteResponse.status).toBe(200)
    expect(deleteQuery.delete).toHaveBeenCalled()
  })
})

describe('Supabase-backed course content relationships', () => {
  it('creates modules and lessons and scopes lessons to the course modules', async () => {
    const moduleRow = { id: 'module-1', course_id: 'course-1', title: 'Foundations', sort_order: 1 }
    const lessonRow = { id: 'lesson-1', module_id: 'module-1', title: 'Atoms', content: '{"root":{}}', video_url: null, pdf_url: null }
    const moduleInsert = makeQuery({ data: moduleRow, error: null })
    const moduleRead = makeQuery({ data: [moduleRow], error: null })
    const lessonInsert = makeQuery({ data: lessonRow, error: null })
    const lessonRead = makeQuery({ data: [lessonRow], error: null })
    useQueries(['modules', moduleInsert,], ['modules', moduleRead], ['lessons', lessonInsert], ['modules', makeQuery({ data: [moduleRow], error: null })], ['lessons', lessonRead])

    await expect(addModule({ courseId: 'course-1', title: 'Foundations', order: 1 })).resolves.toMatchObject({ id: 'module-1', courseId: 'course-1' })
    await expect(addLesson({ moduleId: 'module-1', title: 'Atoms', content: '{"root":{}}' })).resolves.toMatchObject({ id: 'lesson-1', moduleId: 'module-1' })
    await expect(getLessonsByCourseFile('course-1')).resolves.toEqual([expect.objectContaining({ id: 'lesson-1', moduleId: 'module-1', content: '{"root":{}}' })])
    expect(lessonRead.in).toHaveBeenCalledWith('module_id', ['module-1'])
  })
})
