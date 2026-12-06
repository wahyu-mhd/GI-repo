'use client'

import { useEffect, useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { useRouter } from '@/navigation'
import { createClient } from '@/lib/supabase/client'

export function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), [])
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    const isProtectedPath = /\/(student|teacher|superuser)(\/|$)/.test(pathname)
    if (!isProtectedPath) return

    const redirectToLogin = () => router.replace('/auth/login?reason=session-expired')
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') && !session) {
        redirectToLogin()
      }
    })

    supabase.auth.getUser().then(({ error }) => {
      if (error) redirectToLogin()
    })

    return () => data.subscription.unsubscribe()
  }, [pathname, router, supabase])

  return children
}
