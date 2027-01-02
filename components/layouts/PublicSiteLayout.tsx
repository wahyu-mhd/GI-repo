import type { ReactNode } from 'react'

import LanguageSwitcher from '@/components/language-switcher'
import { ThemeToggle } from '@/components/theme-toggle'
import { Link } from '@/navigation'
import { Button } from '@/components/ui/button'

export function PublicSiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="font-serif text-lg font-bold tracking-tight text-primary">
            Global Indo
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-muted-foreground sm:flex" aria-label="Public navigation">
            <Link href="/news" className="transition hover:text-foreground">News and updates</Link>
          </nav>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <ThemeToggle />
            <Button asChild size="sm"><Link href="/auth/login">Sign in</Link></Button>
          </div>
        </div>
      </header>
      {children}
    </div>
  )
}
