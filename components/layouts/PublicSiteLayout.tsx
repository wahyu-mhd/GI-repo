 'use client'

import type { ReactNode } from 'react'
import {useTranslations} from 'next-intl'

import LanguageSwitcher from '@/components/language-switcher'
import { ThemeToggle } from '@/components/theme-toggle'
import { Link } from '@/navigation'
import { Button } from '@/components/ui/button'

export function PublicSiteLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('public')
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="font-serif text-lg font-bold tracking-tight text-primary">
            Global Indo
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-muted-foreground sm:flex" aria-label={t('navigation')}>
            <Link href="/news" className="rounded-sm transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{t('news')}</Link>
          </nav>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <ThemeToggle />
            <Button asChild size="sm"><Link href="/auth/login">{t('signIn')}</Link></Button>
          </div>
        </div>
      </header>
      {children}
    </div>
  )
}
