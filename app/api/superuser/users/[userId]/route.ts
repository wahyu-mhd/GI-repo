import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { requireSuperuser } from '@/lib/permissions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const guard = await requireSuperuser()
  if (guard.response) return guard.response
  const { userId } = await params
  const supabaseAdmin = createSupabaseAdminClient()
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('id, role')
    .eq('id', userId)
    .maybeSingle()
  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 })
  if (!profile) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (profile.role === 'superuser') {
    return NextResponse.json({ error: 'Cannot delete superuser' }, { status: 400 })
  }
  const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId)
  if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const guard = await requireSuperuser()
  if (guard.response) return guard.response
  try {
    const { userId } = await params
    const body = (await request.json()) as { name?: string; email?: string }
    if (!body.name || !body.email) {
      return NextResponse.json({ error: 'name and email are required' }, { status: 400 })
    }
    const supabaseAdmin = createSupabaseAdminClient()
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, display_name, role, can_manage_students')
      .eq('id', userId)
      .maybeSingle()
    if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 })
    if (!profile) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (profile.role === 'superuser') {
      return NextResponse.json({ error: 'Cannot edit superuser' }, { status: 400 })
    }
    const name = body.name.trim()
    const email = body.email.trim()
    if (!name || !email) return NextResponse.json({ error: 'name and email cannot be empty' }, { status: 400 })

    const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(userId, { email })
    if (authError) return NextResponse.json({ error: authError.message }, { status: 400 })
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({ display_name: name })
      .eq('id', userId)
    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })

    return NextResponse.json({
      id: userId,
      name,
      email,
      role: profile.role,
      canManageStudents: profile.can_manage_students ?? false,
    })
  } catch (error) {
    console.error('PUT /api/superuser/users/[userId] error', error)
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}
