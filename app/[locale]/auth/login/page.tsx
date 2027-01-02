'use client'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { apiPost } from '@/lib/api'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter, useSearchParams } from 'next/navigation'
import { PublicSiteLayout } from '@/components/layouts/PublicSiteLayout'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

function LoginContent() {
  const t = useTranslations('auth.login')
  const params = useSearchParams()
  const supabase = createClient()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [loginError, setLoginError] = useState<string | null>(null)
  const initialRole = params.get('as') === 'student' ? 'student' : 'teacher'
  const [role, setRole] = useState<'student' | 'teacher' | 'superuser'>(
    initialRole === 'teacher' ? 'teacher' : 'student'
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [resetEmail, setResetEmail] = useState('')
  const [resetStatus, setResetStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [resetMessage, setResetMessage] = useState('')

  return (
    <PublicSiteLayout><main className="min-h-[calc(100vh-73px)] bg-muted/30 px-4 py-12"><Card className="mx-auto max-w-md shadow-lg"><CardHeader><CardTitle className="text-2xl">{t('title')}</CardTitle><CardDescription>
        {role === 'superuser'
          ? t('asSuperuser')
          : role === 'teacher'
            ? t('asTeacher')
            : t('asStudent')}
      </CardDescription></CardHeader><CardContent>

      {initialRole === 'teacher' && (
        <div className="mb-3 flex gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={role === 'teacher'}
              onChange={() => setRole('teacher')}
            />
            {t('teacher')}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={role === 'superuser'}
              onChange={() => setRole('superuser')}
            />
            {t('superuser')}
          </label>
        </div>
      )}

      <div className="space-y-3">
        <input
          type="email"
          placeholder={t('email')}
          className="w-full rounded border px-3 py-2 text-sm"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />

        <input
          type="password"
          placeholder={t('password')}
          className="w-full rounded border px-3 py-2 text-sm"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />

        <Button
          type="button"
          onClick={async () => {
            setLoading(true)
            setLoginError(null)

            const { data: authData, error } = await supabase.auth.signInWithPassword({
              email: email.trim(),
              password,
            })

            setLoading(false)

            if (error) {
              setLoginError(error.message)
              return
            }

            const userId = authData.user?.id
            if (!userId) {
              setLoginError('Missing user id')
              return
            }

            const profileResponse = await fetch('/api/auth/me', { cache: 'no-store' })
            if (!profileResponse.ok) {
              await supabase.auth.signOut()
              setLoginError('Your account profile could not be loaded.')
              return
            }
            const { profile } = await profileResponse.json()

            if (role === 'teacher' && profile?.role !== 'teacher') {
              await supabase.auth.signOut()
              setLoginError('You must be logged in as a teacher to view this page.')
              return
            }
            if (role === 'superuser' && profile?.role !== 'superuser') {
              await supabase.auth.signOut()
              setLoginError('You must be logged in as a superuser to view this page.')
              return
            }
            const redirectTo = params.get('redirectTo')
            // if (redirectTo) {
            //   router.push(redirectTo)
            //   return
            // }
            const isSafeRedirect =
              redirectTo &&
              redirectTo.startsWith('/') &&
              !redirectTo.startsWith('//')

            if (isSafeRedirect) {
              router.push(redirectTo)
              return
            }

            if (profile.role === 'superuser') {
              router.push('/superuser')
            } else if (profile.role === 'teacher') {
              router.push('/teacher/courses')
            } else {
              router.push('/student/courses')
            }
            // // fallback after login; keep your current default
            // router.push('/teacher/courses')
          }}
          disabled={loading}
        >
          {loading ? t('loading') : t('cta')}
        </Button>
        {loginError && (
          <p className="text-xs text-rose-600">{loginError}</p>
        )}

      </div>

      <div className="mt-6 border-t pt-4">
        <h2 className="text-sm font-semibold text-slate-700">{t('forgotTitle')}</h2>
        <p className="text-xs text-slate-500 mt-1">{t('forgotHelp')}</p>
        <div className="mt-3 space-y-2">
          <input
            type="email"
            placeholder={t('forgotEmailPlaceholder')}
            className="w-full rounded border px-3 py-2 text-sm"
            value={resetEmail}
            onChange={e => setResetEmail(e.target.value)}
          />
          <Button
            variant="secondary"
            type="button"
            onClick={async () => {
              if (!resetEmail.trim()) {
                setResetStatus('error')
                setResetMessage(t('forgotError'))
                return
              }
              setResetStatus('sending')
              setResetMessage('')
              try {
                const res = await apiPost('/api/auth/request-reset', {
                  email: resetEmail.trim(),
                })
                if (!res.ok) {
                  throw new Error('reset failed')
                }
                setResetStatus('sent')
                setResetMessage(t('forgotSuccess'))
              } catch {
                setResetStatus('error')
                setResetMessage(t('forgotError'))
              }
            }}
            disabled={resetStatus === 'sending'}
          >
            {resetStatus === 'sending' ? t('forgotSending') : t('forgotCta')}
          </Button>
          {resetMessage && (
            <p
              className={[
                'text-xs',
                resetStatus === 'sent' ? 'text-emerald-600' : 'text-rose-600',
              ].join(' ')}
            >
              {resetMessage}
            </p>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-500 mt-4">{t('disclaimer')}</p>
    </CardContent></Card></main></PublicSiteLayout>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LoginContent />
    </Suspense>
  )
}
