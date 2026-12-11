'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/navigation'
import { Course } from '@/lib/mockData'
import { apiGet } from '@/lib/api'
import { PageHeader } from '@/components/layouts/PageHeader'
import { Card, CardContent } from '@/components/ui/card'
import { CardSkeleton } from '@/components/ui/skeleton'
import { EmptyState, ErrorState } from '@/components/ui/feedback-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function TeacherCoursesPage() {
  const t = useTranslations('teacher.courses')
  const router = useRouter()
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [authLoading, setAuthLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [teacherName, setTeacherName] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const [isSuperuser, setIsSuperuser] = useState(false)

  useEffect(() => {
    apiGet('/api/auth/me', { cache: 'no-store' }).then(async response => {
      if (!response.ok) {
        setAuthError(t('authRequired'))
        router.push('/auth/login?as=teacher&redirectTo=/teacher/courses')
        return
      }
      const { profile } = await response.json()
      if (profile.role !== 'teacher' && profile.role !== 'superuser') {
        setAuthError(t('teacherRequired'))
        return
      }
      setTeacherId(profile.id)
      setTeacherName(profile.displayName ?? '')
      setIsSuperuser(profile.role === 'superuser')
    }).catch(() => setAuthError(t('authRequired'))).finally(() => setAuthLoading(false))
  }, [router, t])

  useEffect(() => {
    apiGet('/api/courses', { cache: 'no-store' }).then(async response => {
      if (!response.ok) throw new Error(t('loadError'))
      setCourses((await response.json()) as Course[])
    }).catch(loadError => setError(loadError instanceof Error ? loadError.message : t('loadError'))).finally(() => setLoading(false))
  }, [t])

  const myCourses = useMemo(() => isSuperuser ? courses : courses.filter(course => course.teacherId === teacherId), [courses, isSuperuser, teacherId])
  const filteredCourses = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    if (!query) return myCourses
    return myCourses.filter(course => [course.title, course.description, course.subject, course.stage, `grade ${course.grade}`].join(' ').toLowerCase().includes(query))
  }, [myCourses, searchTerm])
  const publishedCount = myCourses.filter(course => course.isPublished).length
  const draftCount = myCourses.length - publishedCount

  return (
    <section className="space-y-8">
      <PageHeader title={t('overviewTitle')} description={authLoading ? t('loading') : t('overviewSubtitle', { name: teacherName })} actions={<Button asChild><Link href="/teacher/courses/new">{t('create')}</Link></Button>} />
      {authError && <ErrorState title={t('authRequired')} description={authError} />}
      {error && <ErrorState title={t('loadError')} description={error} />}
      {!authLoading && !authError && <div className="grid gap-4 sm:grid-cols-3"><Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">{t('totalCourses')}</p><p className="mt-1 text-3xl font-semibold">{myCourses.length}</p></CardContent></Card><Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">{t('publishedCourses')}</p><p className="mt-1 text-3xl font-semibold text-success">{publishedCount}</p></CardContent></Card><Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">{t('draftCourses')}</p><p className="mt-1 text-3xl font-semibold">{draftCount}</p></CardContent></Card></div>}
      {loading && <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 3 }, (_, index) => <CardSkeleton key={index} />)}</div>}
      {!loading && !error && !authError && myCourses.length === 0 && <EmptyState title={t('empty')} description={t('emptyDescription')} />}
      {!loading && !error && !authError && myCourses.length > 0 && <div className="space-y-4"><Input type="search" value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} />{filteredCourses.length === 0 ? <EmptyState title={t('noResults')} description={t('searchPlaceholder')} /> : <div className="grid gap-4 md:grid-cols-2">{filteredCourses.map(course => <Link key={course.id} href={`/teacher/courses/${course.id}`} className="group"><Card className="h-full transition-shadow group-hover:shadow-md"><CardContent className="flex h-full flex-col gap-4 p-6"><div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">{course.title}</h2><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{course.description}</p></div><Badge variant={course.isPublished ? 'success' : 'secondary'}>{course.isPublished ? t('published') : t('draft')}</Badge></div><div className="mt-auto flex flex-wrap gap-2 text-xs text-muted-foreground"><span>{t('gradeLabel', { grade: course.grade })}</span><span>•</span><span className="capitalize">{course.stage}</span><span>•</span><span className="capitalize">{course.subject}</span></div><span className="text-sm font-medium text-primary">{t('manageCourse')}</span></CardContent></Card></Link>)}</div>}</div>}
    </section>
  )
}
