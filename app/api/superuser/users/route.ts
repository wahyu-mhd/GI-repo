import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { requireSuperuser } from '@/lib/permissions'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const guard = await requireSuperuser()
  if (guard.response) return guard.response
  const supabaseAdmin = createSupabaseAdminClient()

  // 1) Get profiles (no email here)
  const { data: profiles, error: profileErr } = await supabaseAdmin
    .from('profiles')
    .select('id, display_name, role, can_manage_students')

  if (profileErr) {
    return NextResponse.json({ error: profileErr.message }, { status: 500 })
  }

  // 2) Get auth users (emails live here)
  // NOTE: listUsers is paginated; adjust perPage if you expect more than 500 later.
  const { data: usersRes, error: usersErr } = await supabaseAdmin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  })

  if (usersErr) {
    return NextResponse.json({ error: usersErr.message }, { status: 500 })
  }

  const emailById = new Map(usersRes.users.map((u) => [u.id, u.email ?? null]))

  // 3) Merge
  const result = (profiles ?? []).map((p) => ({
    id: p.id,
    display_name: p.display_name,
    role: p.role,
    email: emailById.get(p.id) ?? null,
    canManageStudents: p.can_manage_students ?? false,
  }))

  return NextResponse.json(result)
}

export async function POST(request: Request) {
  const guard = await requireSuperuser()
  if (guard.response) return guard.response
  try {
    const body = (await request.json()) as {
      name?: string
      email?: string
      role?: 'student' | 'teacher'
      canManageStudents?: boolean
    }

    if (!body.name || !body.role || !body.email) {
      return NextResponse.json({ error: 'name, role, and email are required' }, { status: 400 })
    }
    if (!['student', 'teacher'].includes(body.role)) {
      return NextResponse.json({ error: 'role must be student or teacher' }, { status: 400 })
    }

    const email = body.email.trim()
    if (!email) {
      return NextResponse.json({ error: 'email cannot be empty' }, { status: 400 })
    }

    const supabaseAdmin = createSupabaseAdminClient()
    const appBaseUrl = process.env.APP_BASE_URL ?? 'http://localhost:3000'
    const recoveryRedirect = `${appBaseUrl}/en/auth/update-password`
    const { data: createdUser, error: createError } =
      await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
        redirectTo: recoveryRedirect,
        data: { name: body.name.trim(), role: body.role },
      })

    if (createError || !createdUser.user) {
      return NextResponse.json({ error: createError?.message ?? 'Failed to create user' }, { status: 500 })
    }

    // const { error: profileError } = await supabaseAdmin
    //   .from('profiles')
    //   .insert({
    //     id: createdUser.user.id,
    //     display_name: body.name,
    //     email,
    //     role: body.role,
    //     can_manage_students: body.role === 'teacher' ? Boolean(body.canManageStudents) : null,
    //   })
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert(
        {
          id: createdUser.user.id,
          display_name: body.name.trim(),
          role: body.role,
          can_manage_students: body.role === 'teacher' ? Boolean(body.canManageStudents) : false,
        },
        { onConflict: 'id' }
      )

    if (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(createdUser.user.id)
      return NextResponse.json({ error: profileError.message }, { status: 500 })
    }

    return NextResponse.json(
      {
        id: createdUser.user.id,
        name: body.name.trim(),
        email,
        role: body.role,
        canManageStudents: body.role === 'teacher' ? Boolean(body.canManageStudents) : undefined,
        invitationSent: true,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('POST /api/superuser/users error', error)
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
  }
}

