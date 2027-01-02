// app/student/courses/page.tsx
'use client'

import { useEffect, useMemo, useState } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ArrowRight, CheckCircle2, Clock3, PlayCircle } from 'lucide-react'
import { Link } from '@/navigation'
import { Course, StudentProgress } from '@/lib/mockData'
import { apiGet } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { CardSkeleton } from '@/components/ui/skeleton'
import { EmptyState, ErrorState } from '@/components/ui/feedback-state'
import { PageHeader } from '@/components/layouts/PageHeader'

type Enrollment = { id: string; courseId: string; studentId: string }
type StatusFilter = 'all' | 'in-progress' | 'not-started' | 'completed'
type SortOption = 'recent' | 'title' | 'progress'

type CourseOverview = Course & {
  progressRecord?: StudentProgress
  percentComplete: number
  completedLessons: number
  totalLessons: number
}

function getPercentComplete(progressRecord: StudentProgress | undefined) {
  if (!progressRecord) return 0
  if (typeof progressRecord.percentComplete === 'number') {
    return Math.min(100, Math.max(0, Math.round(progressRecord.percentComplete)))
  }
  if (progressRecord.totalLessons <= 0) return 0
  return Math.min(100, Math.round((progressRecord.completedLessons / progressRecord.totalLessons) * 100))
}

export default function StudentCoursesPage() {
  const t = useTranslations('student.courses')
  const locale = useLocale()
  const [courses, setCourses] = useState<Course[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [progressRecords, setProgressRecords] = useState<StudentProgress[]>([])
  const [sessionUserId, setSessionUserId] = useState<string | null>(null)
  const [sessionName, setSessionName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [sortOption, setSortOption] = useState<SortOption>('recent')

  useEffect(() => {
    const loadIdentity = async () => {
      const response = await apiGet('/api/auth/me', { cache: 'no-store' })
      if (!response.ok) throw new Error('Authentication required')
      const context = await response.json()
      setSessionUserId(context.user.id)
      setSessionName(context.profile.displayName)
    }

    loadIdentity().catch(loadError => {
      console.error(loadError)
      setError(t('loadError'))
      setLoading(false)
    })
  }, [t])

  useEffect(() => {
    if (!sessionUserId) return

    const load = async () => {
      try {
        const [coursesRes, enrollRes, progressRes] = await Promise.all([
          apiGet('/api/courses', { cache: 'no-store' }),
          apiGet('/api/enrollments', { cache: 'no-store' }),
          apiGet(`/api/progress?studentId=${encodeURIComponent(sessionUserId)}`, { cache: 'no-store' }),
        ])
        if (!coursesRes.ok || !enrollRes.ok || !progressRes.ok) throw new Error('Failed to load student overview')

        setCourses((await coursesRes.json()) as Course[])
        setEnrollments((await enrollRes.json()) as Enrollment[])
        setProgressRecords((await progressRes.json()) as StudentProgress[])
      } catch (loadError) {
        console.error(loadError)
        setError(t('loadError'))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [sessionUserId, t])

  const enrolledCourseIds = useMemo(
    () => new Set(enrollments.filter(enrollment => enrollment.studentId === sessionUserId).map(enrollment => enrollment.courseId)),
    [enrollments, sessionUserId],
  )

  const courseOverviews = useMemo(() => courses
    .filter(course => enrolledCourseIds.has(course.id))
    .map(course => {
      const progressRecord = progressRecords.find(progress => progress.courseId === course.id)
      return {
        ...course,
        progressRecord,
        percentComplete: getPercentComplete(progressRecord),
        completedLessons: progressRecord?.completedLessons ?? 0,
        totalLessons: progressRecord?.totalLessons ?? 0,
      }
    }), [courses, enrolledCourseIds, progressRecords])

  const filteredCourses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const matchingCourses = courseOverviews.filter(course => {
      const matchesQuery = !normalizedQuery || [course.title, course.description, course.subject, String(course.grade), course.teacherName]
        .join(' ').toLowerCase().includes(normalizedQuery)
      const matchesStatus = statusFilter === 'all'
        || (statusFilter === 'completed' && course.percentComplete >= 100)
        || (statusFilter === 'in-progress' && course.percentComplete > 0 && course.percentComplete < 100)
        || (statusFilter === 'not-started' && course.percentComplete === 0)
      return matchesQuery && matchesStatus
    })

    return [...matchingCourses].sort((left, right) => {
      if (sortOption === 'title') return left.title.localeCompare(right.title)
      if (sortOption === 'progress') return right.percentComplete - left.percentComplete
      return new Date(right.progressRecord?.updatedAt ?? 0).getTime() - new Date(left.progressRecord?.updatedAt ?? 0).getTime()
    })
  }, [courseOverviews, query, sortOption, statusFilter])

  const continueCourse = useMemo(() => {
    const activeCourses = courseOverviews
      .filter(course => course.percentComplete < 100 && course.progressRecord)
      .sort((left, right) => new Date(right.progressRecord?.updatedAt ?? 0).getTime() - new Date(left.progressRecord?.updatedAt ?? 0).getTime())
    return activeCourses[0] ?? courseOverviews.find(course => course.percentComplete < 100) ?? courseOverviews[0]
  }, [courseOverviews])

  const activity = useMemo(() => courseOverviews
    .filter(course => course.progressRecord)
    .sort((left, right) => new Date(right.progressRecord?.updatedAt ?? 0).getTime() - new Date(left.progressRecord?.updatedAt ?? 0).getTime())
    .slice(0, 3), [courseOverviews])

  const getResumeHref = (course: CourseOverview) => {
    if (course.progressRecord?.lastLessonId) return `/student/courses/${course.id}/lessons/${course.progressRecord.lastLessonId}`
    if (course.progressRecord?.lastQuizId) return `/student/courses/${course.id}/quizzes/${course.progressRecord.lastQuizId}`
    return `/student/courses/${course.id}`
  }

  return (
    <section className="space-y-8">
      <PageHeader title={t('overviewTitle')} description={t('overviewSubtitle', { name: sessionName })} />

      {error && <ErrorState title={t('loadError')} description={error} />}
      {loading && !error && <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }, (_, index) => <CardSkeleton key={index} />)}</div>}

      {!loading && !error && courseOverviews.length === 0 && <EmptyState title={t('empty')} description={t('subtitle', { name: sessionName })} />}

      {!loading && !error && courseOverviews.length > 0 && (
        <>
          {continueCourse && (
            <Card className="overflow-hidden border-primary/20 bg-primary/[0.04]">
              <CardContent className="flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
                <div className="space-y-3">
                  <Badge variant="info"><PlayCircle /> {t('continueTitle')}</Badge>
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight">{continueCourse.title}</h2>
                    <p className="mt-1 text-muted-foreground">{t('continueDescription')}</p>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground"><Progress value={continueCourse.percentComplete} className="max-w-56" /><span>{continueCourse.percentComplete}%</span></div>
                </div>
                <Button asChild className="shrink-0"><Link href={getResumeHref(continueCourse)}>{continueCourse.percentComplete > 0 ? t('continue') : t('openCourse')}<ArrowRight /></Link></Button>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div><h2 className="text-xl font-semibold tracking-tight">{t('coursesTitle')}</h2><p className="text-sm text-muted-foreground">{t('subtitle', { name: sessionName })}</p></div>
                <div className="flex flex-wrap gap-2">
                  <select value={statusFilter} onChange={event => setStatusFilter(event.target.value as StatusFilter)} aria-label={t('filterLabel')} className="h-10 rounded-lg border bg-background px-3 text-sm">
                    <option value="all">{t('allCourses')}</option><option value="in-progress">{t('inProgress')}</option><option value="not-started">{t('notStarted')}</option><option value="completed">{t('completed')}</option>
                  </select>
                  <select value={sortOption} onChange={event => setSortOption(event.target.value as SortOption)} aria-label={t('sortLabel')} className="h-10 rounded-lg border bg-background px-3 text-sm">
                    <option value="recent">{t('sortRecent')}</option><option value="title">{t('sortTitle')}</option><option value="progress">{t('sortProgress')}</option>
                  </select>
                </div>
              </div>

              <Input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('searchPlaceholder')} aria-label={t('searchPlaceholder')} />

              {filteredCourses.length === 0 ? <EmptyState title={t('noResults')} description={t('searchPlaceholder')} /> : (
                <div className="grid gap-4 md:grid-cols-2">
                  {filteredCourses.map(course => (
                    <Card key={course.id} className="h-full transition-shadow hover:shadow-md">
                      <CardHeader>
                        <div className="flex items-start justify-between gap-3">
                          <div><CardTitle>{course.title}</CardTitle><CardDescription className="mt-2 line-clamp-2">{course.description}</CardDescription></div>
                          <Badge variant={course.percentComplete >= 100 ? 'success' : 'secondary'}>{course.percentComplete >= 100 ? t('completed') : course.percentComplete > 0 ? t('inProgress') : t('notStarted')}</Badge>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground"><span>{t('grade', { grade: course.grade })}</span><span>•</span><span>{course.subject}</span><span>•</span><span>{t('teacher', { name: course.teacherName })}</span></div>
                      </CardHeader>
                      <CardContent className="mt-auto space-y-4">
                        <div className="space-y-2"><div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{t('lessonCount', { completed: course.completedLessons, total: course.totalLessons })}</span><span className="font-medium">{course.percentComplete}%</span></div><Progress value={course.percentComplete} aria-label={`${course.title} ${course.percentComplete}%`} /></div>
                        <Button asChild variant="outline" className="w-full"><Link href={getResumeHref(course)}>{course.percentComplete > 0 && course.percentComplete < 100 ? t('continue') : t('openCourse')}<ArrowRight /></Link></Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <Card className="h-fit">
              <CardHeader><CardTitle>{t('activityTitle')}</CardTitle><CardDescription>{t('activityDescription')}</CardDescription></CardHeader>
              <CardContent>
                {activity.length === 0 ? <p className="text-sm text-muted-foreground">{t('activityEmpty')}</p> : <div className="space-y-4">{activity.map(course => (
                  <Link key={course.id} href={getResumeHref(course)} className="group -mx-2 flex gap-3 rounded-lg p-2 hover:bg-muted/60">
                    <div className="mt-0.5 rounded-full bg-primary/10 p-2 text-primary">{course.percentComplete >= 100 ? <CheckCircle2 className="size-4" /> : <Clock3 className="size-4" />}</div>
                    <div className="min-w-0"><p className="truncate text-sm font-medium group-hover:text-primary">{course.title}</p><p className="mt-1 text-xs text-muted-foreground">{t('activityProgress', { percent: course.percentComplete })}</p>{course.progressRecord?.updatedAt && <p className="mt-1 text-xs text-muted-foreground">{new Intl.DateTimeFormat(locale).format(new Date(course.progressRecord.updatedAt))}</p>}</div>
                  </Link>
                ))}</div>}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </section>
  )
}
