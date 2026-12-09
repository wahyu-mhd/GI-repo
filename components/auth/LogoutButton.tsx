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
      className="rounded-md px-2 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      onClick={async () => {
        await supabase.auth.signOut()
        router.replace('/auth/login')
      }}
    >
      Sign out
    </button>
  )
}
