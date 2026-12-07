import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthContext } from '@/lib/auth'

const { getAuthContext, createSupabaseAdminClient } = vi.hoisted(() => ({
  getAuthContext: vi.fn(),
  createSupabaseAdminClient: vi.fn(),
}))

vi.mock('@/lib/auth', () => ({
  getAuthContext,
}))

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient,
}))

import { canAccessStudentInCourse, requireSuperuser } from '@/lib/permissions'

const student: AuthContext = {
  user: { id: 'student-a', email: 'a@example.com' },
  profile: { id: 'student-a', displayName: 'Student A', role: 'student', canManageStudents: false },
}

const teacher: AuthContext = {
  user: { id: 'teacher-a', email: 'teacher@example.com' },
  profile: { id: 'teacher-a', displayName: 'Teacher A', role: 'teacher', canManageStudents: true },
}

const superuser: AuthContext = {
  user: { id: 'admin-a', email: 'admin@example.com' },
  profile: { id: 'admin-a', displayName: 'Admin', role: 'superuser', canManageStudents: true },
}

describe('server permission guards', () => {
  beforeEach(() => getAuthContext.mockReset())

  it('returns 401 when no authenticated context exists', async () => {
    getAuthContext.mockResolvedValue(null)
    const result = await requireSuperuser()
    expect(result.context).toBeNull()
    expect(result.response?.status).toBe(401)
  })

  it('returns 403 when an authenticated non-superuser calls a superuser guard', async () => {
    getAuthContext.mockResolvedValue(teacher)
    const result = await requireSuperuser()
    expect(result.context).toBeNull()
    expect(result.response?.status).toBe(403)
  })

  it('allows a superuser through the superuser guard', async () => {
    getAuthContext.mockResolvedValue(superuser)
    const result = await requireSuperuser()
    expect(result.context).toEqual(superuser)
    expect(result.response).toBeNull()
  })

  it('does not allow a student to inspect another student record', async () => {
    await expect(canAccessStudentInCourse(student, 'student-b', 'course-a')).resolves.toBe(false)
  })

  it('does not allow a teacher without course access to inspect a student record', async () => {
    createSupabaseAdminClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null }),
          }),
        }),
      }),
    })
    await expect(canAccessStudentInCourse(teacher, 'student-b', 'course-a')).resolves.toBe(false)
  })
})
