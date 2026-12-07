// import { NextResponse } from 'next/server'
// import { addEnrollment, readEnrollments } from '@/lib/userStore'

// export const runtime = 'nodejs'
// export const dynamic = 'force-dynamic'

// export async function GET() {
//   const enrollments = await readEnrollments()
//   return NextResponse.json(enrollments)
// }

// export async function POST(request: Request) {
//   try {
//     const body = (await request.json()) as { courseId?: string; studentId?: string }
//     if (!body.courseId || !body.studentId) {
//       return NextResponse.json({ error: 'courseId and studentId are required' }, { status: 400 })
//     }
//     const enrollment = await addEnrollment(body.courseId, body.studentId)
//     return NextResponse.json(enrollment, { status: 201 })
//   } catch (error) {
//     console.error('POST /api/superuser/enrollments error', error)
//     return NextResponse.json({ error: 'Failed to add enrollment' }, { status: 500 })
//   }
// }
import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { requireSuperuser } from '@/lib/permissions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const guard = await requireSuperuser()
  if (guard.response) return guard.response
  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('enrollments')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const mapped = (data ?? []).map((row) => ({
    id: row.id,
    courseId: row.course_id,
    studentId: row.student_id,
    createdAt: row.created_at,
  }))

  return NextResponse.json(mapped)
}
export async function POST(req: Request) {
  const guard = await requireSuperuser()
  if (guard.response) return guard.response
  const body = await req.json()
  const { courseId, studentId } = body

  if (!courseId || !studentId) {
    return NextResponse.json(
      { error: 'courseId and studentId are required' },
      { status: 400 }
    )
  }

  const supabase = createSupabaseAdminClient()

  const { data, error } = await supabase
    .from('enrollments')
    .insert({
      course_id: courseId,
      student_id: studentId,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(
    {
      id: data.id,
      courseId: data.course_id,
      studentId: data.student_id,
      createdAt: data.created_at,
    },
    { status: 201 }
  )
}
