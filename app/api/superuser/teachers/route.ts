import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { requireSuperuser } from '@/lib/permissions'

export async function GET() {
  const guard = await requireSuperuser()
  if (guard.response) return guard.response
  const supabase = createSupabaseAdminClient()

  // 1. Fetch profiles
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, display_name, role, can_manage_students')
    .eq('role', 'teacher')

  if (profilesError) {
    return NextResponse.json({ error: profilesError.message }, { status: 500 })
  }

  // 2. Fetch auth users (email)
  const { data: usersRes, error: usersError } =
    await supabase.auth.admin.listUsers({ perPage: 1000 })

  if (usersError) {
    return NextResponse.json({ error: usersError.message }, { status: 500 })
  }

  const emailById = new Map(
    usersRes.users.map(u => [u.id, u.email ?? ''])
  )

  // 3. Merge + normalize shape
  const result = profiles.map(p => ({
    id: p.id,
    name: p.display_name,
    email: emailById.get(p.id) ?? '',
    role: p.role,
    canManageStudents: p.can_manage_students ?? false,
  }))

  return NextResponse.json(result)
}
