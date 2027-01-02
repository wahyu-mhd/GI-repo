'use client'

import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, LayoutDashboard, Menu, BookOpen, Settings, Users, X } from 'lucide-react'

import LanguageSwitcher from '@/components/language-switcher'
import { LogoutButton } from '@/components/auth/LogoutButton'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { apiGet } from '@/lib/api'
import { usePathname, Link } from '@/navigation'
import type { AppRole } from '@/lib/auth'

type NavigationItem = {
  href: string
  label: string
  icon: typeof LayoutDashboard
}

const navigationByRole: Record<AppRole, NavigationItem[]> = {
  student: [
    { href: '/student/courses', label: 'My courses', icon: BookOpen },
    { href: '/student/progress', label: 'Progress', icon: LayoutDashboard },
    { href: '/student/settings', label: 'Settings', icon: Settings },
  ],
  teacher: [
    { href: '/teacher/courses', label: 'My courses', icon: BookOpen },
    { href: '/teacher/settings', label: 'Settings', icon: Settings },
  ],
  superuser: [
    { href: '/superuser', label: 'Administration', icon: Users },
  ],
}

const roleLabels: Record<AppRole, string> = {
  student: 'Student',
  teacher: 'Teacher',
  superuser: 'Superuser',
}

function isCurrentPath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

function labelForSegment(segment: string) {
  const labels: Record<string, string> = {
    student: 'Student',
    teacher: 'Teacher',
    superuser: 'Administration',
    courses: 'Courses',
    progress: 'Progress',
    settings: 'Settings',
    lessons: 'Lessons',
    quizzes: 'Quizzes',
    students: 'Students',
  }
  return labels[segment] ?? segment.replace(/[-_]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
}

function Breadcrumbs({ pathname }: { pathname: string }) {
  const segments = pathname.split('/').filter(Boolean)
  const visibleSegments = segments.filter(segment => !/^\d+$/.test(segment))

  return (
    <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:flex">
      <Link href="/" className="rounded-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Home</Link>
      {visibleSegments.map((segment, index) => {
        const href = `/${visibleSegments.slice(0, index + 1).join('/')}`
        const isLast = index === visibleSegments.length - 1
        return (
          <span key={`${segment}-${index}`} className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5" aria-hidden="true" />
            {isLast ? (
              <span className="font-medium text-foreground">{labelForSegment(segment)}</span>
            ) : (
              <Link href={href} className="rounded-sm transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                {labelForSegment(segment)}
              </Link>
            )}
          </span>
        )
      })}
    </nav>
  )
}

export function WorkspaceShell({ role, children }: { role: AppRole; children: React.ReactNode }) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [account, setAccount] = useState<{ displayName?: string; email?: string } | null>(null)
  const items = useMemo(() => navigationByRole[role], [role])

  useEffect(() => {
    let active = true
    apiGet('/api/auth/me', { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) return
        const body = await response.json()
        if (active) setAccount({ displayName: body.profile?.displayName, email: body.user?.email })
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  const accountHref = role === 'student'
    ? '/student/settings'
    : role === 'teacher'
      ? '/teacher/settings'
      : '/auth/update-password'

  return (
    <div className="min-h-[calc(100vh-1px)] bg-muted/30">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Open navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Menu />
          </Button>
          <Link href="/" className="font-serif text-lg font-bold tracking-tight text-primary">
            Global Indo
          </Link>
          <div className="ml-2 flex-1">
            <Breadcrumbs pathname={pathname} />
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher className="hidden sm:block" />
            <ThemeToggle />
            <div className="hidden items-center gap-2 border-l border-border pl-3 sm:flex">
              <Link href={accountHref} className="max-w-44 truncate text-right text-xs hover:text-primary">
                <span className="block font-semibold text-foreground">{account?.displayName ?? roleLabels[role]}</span>
                <span className="block truncate text-muted-foreground">{account?.email ?? roleLabels[role]}</span>
              </Link>
              <LogoutButton />
            </div>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-foreground/30 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="mx-auto flex w-full max-w-[1600px]">
        <aside className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-border bg-card p-4 shadow-xl transition-transform md:sticky md:top-16 md:z-10 md:h-[calc(100vh-4rem)] md:w-64 md:shrink-0 md:translate-x-0 md:shadow-none ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="mb-6 flex items-center justify-between md:hidden">
            <span className="font-semibold">{roleLabels[role]} workspace</span>
            <Button variant="ghost" size="icon" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X /></Button>
          </div>
          <div className="mb-6 rounded-xl bg-primary/10 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Workspace</p>
            <p className="mt-1 text-sm font-semibold text-foreground">{roleLabels[role]} dashboard</p>
          </div>
          <nav aria-label={`${roleLabels[role]} navigation`} className="space-y-1">
            {items.map(item => {
              const Icon = item.icon
              const active = isCurrentPath(pathname, item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <div className="mt-8 border-t border-border pt-4">
            <Link href={accountHref} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <Settings className="size-4" /> Account settings
            </Link>
            <div className="mt-2 px-3 md:hidden">
              <p className="truncate text-xs font-semibold text-foreground">{account?.displayName ?? roleLabels[role]}</p>
              <p className="truncate text-xs text-muted-foreground">{account?.email ?? roleLabels[role]}</p>
              <div className="mt-2">
                <LogoutButton />
              </div>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
