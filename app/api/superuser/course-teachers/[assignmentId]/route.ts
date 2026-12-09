// import { NextResponse } from 'next/server'
// import { deleteCourseTeacher } from '@/lib/courseTeacherStore'

// export const runtime = 'nodejs'
// export const dynamic = 'force-dynamic'

// export async function DELETE(
//   _req: Request,
//   { params }: { params: Promise<{ assignmentId: string }> }
// ) {
//   try {
//     const { assignmentId } = await params
//     const deleted = await deleteCourseTeacher(assignmentId)
//     if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 })
//     return NextResponse.json({ ok: true })
//   } catch (error) {
//     console.error('DELETE /api/superuser/course-teachers/[assignmentId] error', error)
//     return NextResponse.json({ error: 'Failed to remove teacher from course' }, { status: 500 })
//   }
// }

import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { requireSuperuser } from '@/lib/permissions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ assignmentId: string }> }
) {
  const guard = await requireSuperuser()
  if (guard.response) return guard.response
  const { assignmentId } = await params
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('course_teachers')
    .delete()
    .eq('id', assignmentId)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
