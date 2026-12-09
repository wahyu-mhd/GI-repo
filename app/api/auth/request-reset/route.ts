import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string }
    const email = body.email?.trim()
    if (!email) {
      return NextResponse.json({ error: 'email is required' }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    const redirectTo = `${process.env.APP_BASE_URL ?? 'http://localhost:3000'}/${process.env.NEXT_PUBLIC_DEFAULT_LOCALE ?? 'en'}/auth/update-password`
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('POST /api/auth/request-reset error', error)
    return NextResponse.json({ error: 'Failed to send reset email' }, { status: 500 })
  }
}
