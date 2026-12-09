import { NextResponse } from 'next/server'
import { getAuthContext, type AppRole, type AuthContext } from '@/lib/auth'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'

type GuardResult =
  | { context: AuthContext; response: null }
  | { context: null; response: NextResponse }

export async function requireRoles(roles: readonly AppRole[]): Promise<GuardResult> {
  const context = await getAuthContext()
  if (!context) {
    return { context: null, response: NextResponse.json({ error: 'Authentication required' }, { status: 401 }) }
  }
  if (!roles.includes(context.profile.role)) {
    return { context: null, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { context, response: null }
}

export const requireSuperuser = () => requireRoles(['superuser'])

export async function requireTeacherOrSuperuser() {
  return requireRoles(['teacher', 'superuser'])
}

export function isSuperuser(context: AuthContext) {
  return context.profile.role === 'superuser'
}

export async function canAccessCourse(context: AuthContext, courseId: string) {
  if (isSuperuser(context)) return true
  const supabase = createSupabaseAdminClient()
  const { data: course } = await supabase.from('courses').select('id, teacher_id').eq('id', courseId).maybeSingle()
  if (!course) return false
  if (context.profile.role === 'teacher' && course.teacher_id === context.user.id) return true
  if (context.profile.role !== 'teacher') return false
  const { data: assignment } = await supabase
    .from('course_teachers')
    .select('id')
    .eq('course_id', courseId)
    .eq('teacher_id', context.user.id)
    .maybeSingle()
  return Boolean(assignment)
}

export async function isEnrolled(context: AuthContext, courseId: string, studentId = context.user.id) {
  if (context.profile.role === 'superuser') return true
  if (context.profile.role !== 'student' || studentId !== context.user.id) return false
  const supabase = createSupabaseAdminClient()
  const { data } = await supabase
    .from('enrollments')
    .select('id')
    .eq('course_id', courseId)
    .eq('student_id', studentId)
    .maybeSingle()
  return Boolean(data)
}

export async function requireCourseAccess(context: AuthContext, courseId: string) {
  if (context.profile.role === 'student') {
    return (await isEnrolled(context, courseId))
      ? null
      : NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  return (await canAccessCourse(context, courseId))
    ? null
    : NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}

export async function requireStudentRecord(context: AuthContext, studentId: string) {
  if (context.profile.role === 'student' && context.user.id !== studentId) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  if (context.profile.role === 'teacher' && !context.profile.canManageStudents) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  return null
}

export async function canAccessStudentInCourse(context: AuthContext, studentId: string, courseId: string) {
  if (context.profile.role === 'student') return context.user.id === studentId && await isEnrolled(context, courseId)
  if (context.profile.role === 'superuser') return true
  if (!(await canAccessCourse(context, courseId))) return false
  const supabase = createSupabaseAdminClient()
  const { data } = await supabase
    .from('enrollments')
    .select('id')
    .eq('course_id', courseId)
    .eq('student_id', studentId)
    .maybeSingle()
  return Boolean(data)
}
