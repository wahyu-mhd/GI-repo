'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useRouter } from '@/navigation'
import { useTranslations } from 'next-intl'
import { apiGet, apiPost, apiPut } from '@/lib/api'
import { RichTextEditor } from '@/components/editor/RichTextEditor'
import { PageHeader } from '@/components/layouts/PageHeader'
import { FormActions } from '@/components/ui/form-actions'
import { ErrorState } from '@/components/ui/feedback-state'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

type Course = { id: string; title: string }
type Module = { id: string; title: string }
type Lesson = { id: string; moduleId: string; title: string; content: string; videoUrl?: string; pdfUrl?: string }

type Props = { courseId: string; lessonId?: string }

export function TeacherLessonForm({ courseId, lessonId }: Props) {
  const t = useTranslations('teacher.courseDetail.lessonForm')
  const router = useRouter()
  const editing = Boolean(lessonId)
  const [course, setCourse] = useState<Course | null>(null)
  const [modules, setModules] = useState<Module[]>([])
  const [title, setTitle] = useState('')
  const [moduleId, setModuleId] = useState('')
  const [content, setContent] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [pdfUrl, setPdfUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [creatingModule, setCreatingModule] = useState(false)
  const [newModuleTitle, setNewModuleTitle] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const requests = [
          apiGet('/api/courses', { cache: 'no-store' }),
          apiGet(`/api/courses/${courseId}/modules`, { cache: 'no-store' }),
        ]
        if (lessonId) requests.push(apiGet(`/api/lessons/${lessonId}`, { cache: 'no-store' }))
        const responses = await Promise.all(requests)
        if (!responses[0].ok || !responses[1].ok) throw new Error(t('loadError'))
        const courses = (await responses[0].json()) as Course[]
        const moduleData = (await responses[1].json()) as Module[]
        const foundCourse = courses.find(item => item.id === courseId)
        if (!foundCourse) throw new Error(t('courseNotFound'))
        setCourse(foundCourse)
        setModules(moduleData)
        if (moduleData[0]) setModuleId(moduleData[0].id)
        if (lessonId) {
          const lessonResponse = responses[2]
          if (!lessonResponse?.ok) throw new Error(t('lessonNotFound'))
          const lesson = (await lessonResponse.json()) as Lesson
          setTitle(lesson.title)
          setModuleId(lesson.moduleId)
          setContent(lesson.content)
          setVideoUrl(lesson.videoUrl ?? '')
          setPdfUrl(lesson.pdfUrl ?? '')
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : t('loadError'))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [courseId, lessonId, t])

  const createModule = async () => {
    if (!newModuleTitle.trim()) return
    setCreatingModule(true)
    setError(null)
    try {
      const response = await apiPost(`/api/courses/${courseId}/modules`, { title: newModuleTitle.trim() })
      if (!response.ok) throw new Error(t('moduleCreateError'))
      const created = (await response.json()) as Module
      setModules(previous => [...previous, created])
      setModuleId(created.id)
      setNewModuleTitle('')
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : t('moduleCreateError'))
    } finally {
      setCreatingModule(false)
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) return setError(t('titleRequired'))
    if (!moduleId && modules.length > 0) return setError(t('moduleRequired'))
    setSaving(true)
    setError(null)
    try {
      const payload = { courseId, moduleId: moduleId || undefined, title: trimmedTitle, content, videoUrl: videoUrl.trim() || undefined, pdfUrl: pdfUrl.trim() || undefined }
      const response = lessonId ? await apiPut(`/api/lessons/${lessonId}`, payload) : await apiPost('/api/lessons', payload)
      if (!response.ok) {
        const details = await response.json().catch(() => ({})) as { error?: string }
        throw new Error(details.error || t('saveError'))
      }
      router.push(`/teacher/courses/${courseId}/lessons`)
      router.refresh()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('saveError'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">{t('loading')}</p>
  if (!course) return <ErrorState title={t('courseNotFound')} description={error ?? t('loadError')} />

  return (
    <section className="mx-auto w-full max-w-4xl space-y-6">
      <PageHeader title={editing ? t('editTitle') : t('newTitle')} description={t('course', { title: course.title })} />
      {error && <ErrorState title={t('saveError')} description={error} />}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card><CardHeader><CardTitle>{t('detailsHeading')}</CardTitle></CardHeader><CardContent className="space-y-4">
          <div className="space-y-2"><label htmlFor="lesson-title" className="text-sm font-medium">{t('titleLabel')}</label><Input id="lesson-title" value={title} onChange={event => setTitle(event.target.value)} placeholder={t('titlePlaceholder')} required /></div>
          <div className="space-y-2"><label htmlFor="lesson-module" className="text-sm font-medium">{t('moduleLabel')}</label>{modules.length > 0 ? <select id="lesson-module" value={moduleId} onChange={event => setModuleId(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm" required><option value="">{t('selectModule')}</option>{modules.map(module => <option key={module.id} value={module.id}>{module.title}</option>)}</select> : <p className="text-sm text-muted-foreground">{t('noModules')}</p>}</div>
          <div className="space-y-2"><label htmlFor="new-module" className="text-sm font-medium">{t('newModuleLabel')}</label><div className="flex flex-col gap-2 sm:flex-row"><Input id="new-module" value={newModuleTitle} onChange={event => setNewModuleTitle(event.target.value)} placeholder={t('newModulePlaceholder')} /><button type="button" onClick={createModule} disabled={creatingModule || !newModuleTitle.trim()} className="rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground disabled:opacity-50">{creatingModule ? t('creatingModule') : t('addModule')}</button></div></div>
        </CardContent></Card>
        <Card><CardHeader><CardTitle>{t('contentHeading')}</CardTitle></CardHeader><CardContent><RichTextEditor value={content} onChange={setContent} placeholder={t('contentPlaceholder')} /></CardContent></Card>
        <Card><CardHeader><CardTitle>{t('resourcesHeading')}</CardTitle></CardHeader><CardContent className="grid gap-4 md:grid-cols-2"><div className="space-y-2"><label htmlFor="lesson-video" className="text-sm font-medium">{t('videoLabel')}</label><Input id="lesson-video" type="url" value={videoUrl} onChange={event => setVideoUrl(event.target.value)} placeholder={t('videoPlaceholder')} /></div><div className="space-y-2"><label htmlFor="lesson-pdf" className="text-sm font-medium">{t('pdfLabel')}</label><Input id="lesson-pdf" type="url" value={pdfUrl} onChange={event => setPdfUrl(event.target.value)} placeholder={t('pdfPlaceholder')} /></div></CardContent></Card>
        <FormActions submitLabel={editing ? t('save') : t('create')} submittingLabel={t('saving')} submitting={saving} onCancel={() => router.push(`/teacher/courses/${courseId}/lessons`)} />
      </form>
    </section>
  )
}
