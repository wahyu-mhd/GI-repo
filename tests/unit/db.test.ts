import { beforeEach, describe, expect, it } from 'vitest'
import {
  createCourse,
  createLesson,
  deleteCourse,
  getAllCourses,
  getCourseById,
  getCoursesByTeacher,
  getLessonsByCourse,
  resetDb,
  updateCourse,
} from '@/lib/db'

describe('in-memory course and lesson business logic', () => {
  beforeEach(() => {
    resetDb()
  })

  it('filters courses by teacher and keeps seeded courses available', () => {
    const courses = getAllCourses()
    const teacherCourses = getCoursesByTeacher('user-teacher-1')

    expect(courses.length).toBeGreaterThan(0)
    expect(courses.every(course => course.id && course.title)).toBe(true)
    expect(teacherCourses.length).toBeGreaterThan(0)
    expect(teacherCourses.every(course => course.teacherId === 'user-teacher-1')).toBe(true)
  })

  it('creates, updates, and deletes a course', () => {
    const created = createCourse({
      title: 'Test course',
      description: 'A test course',
      teacherId: 'teacher-test',
      teacherName: 'Test Teacher',
      stage: 'junior',
      grade: 7,
      subject: 'science',
    })

    expect(getCourseById(created.id)).toEqual(created)
    expect(updateCourse(created.id, { title: 'Updated course' })?.title).toBe('Updated course')

    deleteCourse(created.id)
    expect(getCourseById(created.id)).toBeUndefined()
  })

  it('returns lessons for the course through their modules', () => {
    const course = createCourse({
      title: 'Lesson course',
      description: 'A test course',
      teacherId: 'teacher-test',
      teacherName: 'Test Teacher',
      stage: 'elementary',
      grade: 4,
      subject: 'math',
    })

    // The database exposes module creation separately; use a seeded module to
    // verify the existing course-to-module-to-lesson relationship.
    const lesson = createLesson({
      moduleId: 'module-1',
      title: 'Test lesson',
      content: 'Content',
    })

    expect(getLessonsByCourse('course-1')).toContainEqual(lesson)
    expect(getLessonsByCourse(course.id)).toEqual([])
  })
})
