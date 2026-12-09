'use client'

import { usePathname } from 'next/navigation'
import { useRouter } from '@/navigation'
import { createClient } from '@/lib/supabase/client'

export function LogoutButton() {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  if (pathname.includes('/auth/')) return null

  return (
    <button
      type="button"
      className="text-sm text-slate-600 hover:text-slate-900"
      onClick={async () => {
        await supabase.auth.signOut()
        router.replace('/auth/login')
      }}
    >
      Sign out
    </button>
  )
}
