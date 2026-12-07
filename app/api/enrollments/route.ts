import { NextResponse } from 'next/server'
import { getAuthContext } from '@/lib/auth'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function GET() {
  const context = await getAuthContext()
  if (!context) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

  const supabase = createSupabaseAdminClient()
  let query = supabase.from('enrollments').select('id, course_id, student_id, created_at')
  if (context.profile.role === 'student') query = query.eq('student_id', context.user.id)
  if (context.profile.role === 'teacher') {
    const [{ data: ownedCourses }, { data: assignments }] = await Promise.all([
      supabase.from('courses').select('id').eq('teacher_id', context.user.id),
      supabase.from('course_teachers').select('course_id').eq('teacher_id', context.user.id),
    ])
    const courseIds = Array.from(new Set([
      ...(ownedCourses ?? []).map(row => row.id),
      ...(assignments ?? []).map(row => row.course_id),
    ]))
    if (courseIds.length === 0) return NextResponse.json([])
    query = query.in('course_id', courseIds)
  }

  const { data, error } = await query.order('created_at', { ascending: false })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json((data ?? []).map(row => ({
    id: row.id,
    courseId: row.course_id,
    studentId: row.student_id,
    createdAt: row.created_at,
  })))
}
