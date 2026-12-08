import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { requireSuperuser } from '@/lib/permissions'

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ enrollmentId: string }> }
) {
  const guard = await requireSuperuser()
  if (guard.response) return guard.response
  const { enrollmentId } = await params
  const supabase = createSupabaseAdminClient()

  const { error } = await supabase
    .from('enrollments')
    .delete()
    .eq('id', enrollmentId)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
