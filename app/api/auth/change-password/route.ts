import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      newPassword?: string
    }

    const newPassword = body.newPassword?.trim()

    if (!newPassword) {
      return NextResponse.json(
        { error: 'newPassword is required' },
        { status: 400 }
      )
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: 'newPassword must be at least 6 characters' }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('POST /api/auth/change-password error', error)
    return NextResponse.json({ error: 'Failed to update password' }, { status: 500 })
  }
}
