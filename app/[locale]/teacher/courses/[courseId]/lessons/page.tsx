'use client'
// app/teacher/courses/[courseId]/lessons/page.tsx

import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Link } from '@/navigation'
import { apiDelete, apiGet } from '@/lib/api'
import { PageHeader } from '@/components/layouts/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState, ErrorState } from '@/components/ui/feedback-state'

type Course = { id: string; title: string }
type Module = { id: string; title: string }
type Lesson = { id: string; moduleId: string; title: string }

export default function TeacherLessonsPage() {
  const t = useTranslations('teacher.courseDetail.lessonsPage')
  const params = useParams<{ courseId: string }>()
  const courseId = params?.courseId

  const [course, setCourse] = useState<Course | null>(null)
  const [modules, setModules] = useState<Module[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    if (!courseId) return
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const [coursesRes, modulesRes, lessonsRes] = await Promise.all([
          apiGet('/api/courses', { cache: 'no-store' }),
          apiGet(`/api/courses/${courseId}/modules?pruneEmpty=1`, { cache: 'no-store' }),
          apiGet(`/api/courses/${courseId}/lessons`, { cache: 'no-store' }),
        ])

        if (!coursesRes.ok) throw new Error('Failed to load courses')
        if (!modulesRes.ok) throw new Error('Failed to load modules')
        if (!lessonsRes.ok) throw new Error('Failed to load lessons')

        const courses = (await coursesRes.json()) as Course[]
        const foundCourse = courses.find(c => c.id === courseId) ?? null
        if (!foundCourse) throw new Error('Course not found')
        setCourse(foundCourse)

        setModules((await modulesRes.json()) as Module[])
        setLessons((await lessonsRes.json()) as Lesson[])
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [courseId])

  const moduleById = useMemo(() => {
    return new Map(modules.map(module => [module.id, module]))
  }, [modules])

  const normalizedQuery = searchTerm.trim().toLowerCase()
  const filteredLessons = useMemo(() => {
    if (!normalizedQuery) return lessons
    return lessons.filter(lesson => {
      const moduleTitle = moduleById.get(lesson.moduleId)?.title ?? ''
      const searchableText = [lesson.title, moduleTitle]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return searchableText.includes(normalizedQuery)
    })
  }, [lessons, moduleById, normalizedQuery])

  const lessonsByModule = useMemo(() => {
    const grouped: { module: Module; lessons: Lesson[] }[] = []
    const modulesToShow = normalizedQuery
      ? modules.filter(m => filteredLessons.some(l => l.moduleId === m.id))
      : modules
    modulesToShow.forEach(m => {
      grouped.push({ module: m, lessons: filteredLessons.filter(l => l.moduleId === m.id) })
    })
    return grouped
  }, [filteredLessons, modules, normalizedQuery])

  const showSearch = modules.length > 0

  const handleDelete = async (id: string, moduleId: string) => {
    setDeletingId(id)
    setError(null)
    try {
      const res = await apiDelete(`/api/lessons/${id}`)
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to delete lesson')
      }
      setLessons(prev => {
        const next = prev.filter(l => l.id !== id)
        const stillHasLessons = next.some(l => l.moduleId === moduleId)
        if (!stillHasLessons) {
          setModules(curr => curr.filter(m => m.id !== moduleId))
        }
        return next
      })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Could not delete lesson')
    } finally {
      setDeletingId(null)
    }
  }

  if (!courseId) return <p>Missing course.</p>
  if (loading) return <p className="text-sm text-muted-foreground">{t('loading')}</p>
  if (error) return <ErrorState title={t('loadError')} description={error} />
  if (!course) return <EmptyState title={t('courseNotFound')} description={t('noLessons')} />

  return (
    <section className="space-y-6">
      <PageHeader title={t('title')} description={t('course', { title: course.title })} actions={<Button asChild><Link href={`/teacher/courses/${courseId}/lessons/new`}>{t('add')}</Link></Button>} />

      {modules.length === 0 && (
        <p className="text-sm text-slate-500">{t('noModules')}</p>
      )}

      {showSearch && (
        <div>
          <label htmlFor="lesson-search" className="sr-only">{t('searchPlaceholder')}</label>
          <Input
            id="lesson-search"
            type="search"
            value={searchTerm}
            onChange={event => setSearchTerm(event.target.value)}
            placeholder={t('searchPlaceholder')}
          />
        </div>
      )}

      {showSearch && normalizedQuery && filteredLessons.length === 0 && (
        <EmptyState title={t('noResults')} description={t('searchPlaceholder')} />
      )}

      <div className="space-y-6">
        {lessonsByModule.map(({ module, lessons }) => (
          <Card key={module.id}>
            <CardHeader><div className="flex items-center justify-between gap-3"><CardTitle>{t('moduleTitle', { title: module.title })}</CardTitle><Badge variant={lessons.length ? 'success' : 'secondary'}>{t('lessonCount', { count: lessons.length })}</Badge></div></CardHeader>

            {lessons.length === 0 ? (
              <CardContent><p className="text-sm text-muted-foreground">{t('noLessons')}</p></CardContent>
            ) : (
              <CardContent className="grid gap-3 md:grid-cols-2">
                {lessons.map(lesson => (
                  <div
                    key={lesson.id}
                    className="flex flex-col gap-3 rounded-xl border p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-medium">{lesson.title}</h3>
                        <p className="text-xs text-muted-foreground">{t('moduleTitle', { title: module.title })}</p>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Link
                          href={`/teacher/courses/${courseId}/lessons/${lesson.id}/edit`}
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          {t('edit')}
                        </Link>

                        <button
                          className="text-sm text-destructive hover:underline disabled:opacity-60"
                          onClick={() => handleDelete(lesson.id, module.id)}
                          disabled={deletingId === lesson.id}
                        >
                          {deletingId === lesson.id ? t('deleting') : t('delete')}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            )}
          </Card>
        ))}
      </div>
    </section>
  )
}
