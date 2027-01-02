'use client'

import { useEffect, useState } from 'react'
import { Link } from '@/navigation'
import { apiGet } from '@/lib/api'

const sections = [
  ['users', 'Users', 'Invite, edit and remove students and teachers.'],
  ['courses', 'Courses', 'Review course ownership and publishing state.'],
  ['enrolments', 'Enrolments', 'Add students to courses and remove access.'],
  ['assignments', 'Teacher assignments', 'Manage additional course teaching permissions.'],
] as const

export default function SuperuserDashboardPage() {
  const [allowed, setAllowed] = useState<boolean | null>(null)
  useEffect(() => { apiGet('/api/auth/me', { cache: 'no-store' }).then(async response => { if (!response.ok) return setAllowed(false); const data = await response.json(); setAllowed(data.profile?.role === 'superuser') }).catch(() => setAllowed(false)) }, [])
  if (allowed === null) return <p className="text-sm text-muted-foreground">Loading administration…</p>
  if (!allowed) return <p className="text-sm text-destructive">You do not have permission to access administration.</p>
  return <section className="space-y-6"><header><h1 className="text-2xl font-bold">Administration</h1><p className="text-sm text-muted-foreground">Manage users, courses, enrolments and teaching permissions.</p></header><div className="grid gap-4 sm:grid-cols-2">{sections.map(([slug, title, description]) => <Link key={slug} href={`/superuser/${slug}`} className="rounded-2xl border bg-card p-5 shadow-sm transition hover:border-primary hover:shadow-md"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{description}</p><span className="mt-4 inline-block text-sm font-medium text-primary">Open workspace →</span></Link>)}</div></section>
}
