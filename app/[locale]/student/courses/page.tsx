// app/student/courses/page.tsx
'use client'

import { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/navigation'
import { Course } from '@/lib/mockData'
import { Input } from '@/components/ui/input'
import { CardSkeleton } from '@/components/ui/skeleton'
import { EmptyState, ErrorState } from '@/components/ui/feedback-state'
import { PageHeader } from '@/components/layouts/PageHeader'
import { apiGet } from '@/lib/api'

type Enrollment = { id: string; courseId: string; studentId: string }

export default function StudentCoursesPage() {
  const t = useTranslations('student.courses')
  const [courses, setCourses] = useState<Course[]>([])
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [sessionUserId, setSessionUserId] = useState<string | null>(null)
  const [sessionName, setSessionName] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const loadIdentity = async () => {
      const response = await apiGet('/api/auth/me', { cache: 'no-store' })
      if (!response.ok) throw new Error('Authentication required')
      const context = await response.json()
      setSessionUserId(context.user.id)
      setSessionName(context.profile.displayName)
    }
    loadIdentity().catch(error => {
      console.error(error)
      setError(t('loadError'))
      setLoading(false)
    })
  }, [t])

  useEffect(() => {
    if (!sessionUserId) return
    const load = async () => {
      try {
        const [coursesRes, enrollRes] = await Promise.all([
          apiGet('/api/courses', { cache: 'no-store' }),
          apiGet('/api/enrollments', { cache: 'no-store' }),
        ])
        if (!coursesRes.ok || !enrollRes.ok) throw new Error('Failed to load data')
        setCourses((await coursesRes.json()) as Course[])
        setEnrollments((await enrollRes.json()) as Enrollment[])
      } catch (err) {
        console.error(err)
        setError(t('loadError'))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [sessionUserId, t])

  const studentId = sessionUserId
  const enrolledCourseIds = new Set(
    enrollments.filter(e => e.studentId === studentId).map(e => e.courseId)
  )
  const visibleCourses = courses.filter(c => enrolledCourseIds.has(c.id))
  const filteredCourses = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return visibleCourses
    return visibleCourses.filter(course => {
      const haystack = [
        course.title,
        course.description,
        course.subject,
        String(course.grade),
        course.teacherName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(normalized)
    })
  }, [query, visibleCourses])

  return (
    <section className="space-y-4">
      <PageHeader title={t('title')} description={t('subtitle', { name: sessionName })} />

      <div className="max-w-md">
        <Input
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
        />
      </div>

      {error && <ErrorState title={t('loadError')} description={error} />}
      {loading && !error && (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => <CardSkeleton key={index} />)}
        </div>
      )}

      {!loading && !error && visibleCourses.length === 0 && (
        <EmptyState title={t('empty')} description={t('subtitle', { name: sessionName })} />
      )}

      {!loading && !error && visibleCourses.length > 0 && filteredCourses.length === 0 && (
        <EmptyState title={t('noResults')} description={t('searchPlaceholder')} />
      )}

      {!loading && !error && filteredCourses.length > 0 && (
        <div className="max-h-[560px] overflow-y-auto pr-2">
          <div className="grid gap-4 md:grid-cols-2">
            {filteredCourses.map(course => (
              <Link
                key={course.id}
                href={`/student/courses/${course.id}`}
                className="block rounded-lg border bg-white p-4 shadow-sm hover:shadow-md"
              >
                <h2 className="font-semibold">{course.title}</h2>
                <p className="mt-1 text-sm text-slate-700 line-clamp-2">
                  {course.description}
                </p>
                <div className="mt-2 text-xs text-slate-500">
                  {t('grade', { grade: course.grade })} | {course.subject} | {t('teacher', { name: course.teacherName })}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
