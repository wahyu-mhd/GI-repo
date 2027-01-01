'use client'

import {FormEvent, useEffect, useMemo, useState} from 'react'
import {useTranslations} from 'next-intl'
import {useRouter} from '@/navigation'
import {Grade, Stage, Subject} from '@/lib/mockData'
import {apiGet, apiPost} from '@/lib/api'
import { PageHeader } from '@/components/layouts/PageHeader'
import { ErrorState } from '@/components/ui/feedback-state'
import { FormActions } from '@/components/ui/form-actions'

const STAGES: Stage[] = ['elementary', 'junior', 'senior']
const GRADES: Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const SUBJECTS: Subject[] = [
  'math',
  'english',
  'science',
  'indonesian',
  'physics',
  'chemistry',
  'biology',
  'others'
]

export default function TeacherNewCoursePage() {
  const t = useTranslations('teacher.newCourse')
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [stage, setStage] = useState<Stage>('elementary')
  const [grade, setGrade] = useState<Grade>(1)
  const [subject, setSubject] = useState<Subject>('math')
  const [isPublished, setIsPublished] = useState(false)
  const [teacherName, setTeacherName] = useState('')
  const [teacherId, setTeacherId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadTeacher = async () => {
      const response = await apiGet('/api/auth/me', {cache: 'no-store'})
      if (!response.ok) {
        setError('Please log in as a teacher.')
        router.push('/auth/login?as=teacher&redirectTo=/teacher/courses/new')
        return
      }

      const {profile} = await response.json()
      if (profile.role !== 'teacher') {
        setError('You must be logged in as a teacher to create a course.')
        return
      }

      setTeacherId(profile.id)
      setTeacherName(profile.displayName ?? '')
    }

    loadTeacher()
  }, [router])

  const stageOptions = useMemo(
    () => ({
      elementary: t('stage.elementary'),
      junior: t('stage.junior'),
      senior: t('stage.senior')
    }),
    [t]
  )

  const subjectLabels = useMemo(
    () => ({
      math: t('subject.math'),
      english: t('subject.english'),
      science: t('subject.science'),
      indonesian: t('subject.indonesian'),
      physics: t('subject.physics'),
      chemistry: t('subject.chemistry'),
      biology: t('subject.biology'),
      others: t('subject.others')
    }),
    [t]
  )

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      if (!teacherId) {
        throw new Error('Missing teacher id')
      }

      const res = await apiPost('/api/courses', {
        title,
        description,
        stage,
        grade,
        subject,
        teacherId,
        teacherName,
        isPublished,
      })

      if (!res.ok) {
        throw new Error('Failed to create course')
      }

      await res.json()
      router.push('/teacher/courses')
    } catch (err) {
      console.error(err)
      setError(t('createError'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="max-w-xl space-y-4">
      <PageHeader title={t('title')} description={t('subtitle')} />

      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-white p-4 shadow-sm">
        {error && <ErrorState title={t('createError')} description={error} />}

        <div className="space-y-1">
          <label className="text-sm font-medium">{t('courseTitle')}</label>
          <input
            className="w-full rounded border px-3 py-2 text-sm"
            placeholder={t('courseTitlePlaceholder')}
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">{t('description')}</label>
          <textarea
            className="w-full rounded border px-3 py-2 text-sm"
            rows={3}
            placeholder={t('descriptionPlaceholder')}
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1">
            <label className="text-sm font-medium">{t('stage.label')}</label>
            <select
              className="w-full rounded border px-2 py-2 text-sm"
              value={stage}
              onChange={e => setStage(e.target.value as Stage)}
            >
              {STAGES.map(s => (
                <option key={s} value={s}>
                  {stageOptions[s]} {t('stage.suffix')}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">{t('grade.label')}</label>
            <select
              className="w-full rounded border px-2 py-2 text-sm"
              value={grade}
              onChange={e => setGrade(Number(e.target.value) as Grade)}
            >
              {GRADES.map(g => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">{t('subject.label')}</label>
            <select
              className="w-full rounded border px-2 py-2 text-sm"
              value={subject}
              onChange={e => setSubject(e.target.value as Subject)}
            >
              {SUBJECTS.map(s => (
                <option key={s} value={s}>
                  {subjectLabels[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">{t('teacherName')}</label>
          <input
            className="w-full rounded border px-3 py-2 text-sm"
            value={teacherName}
            readOnly
          />
        </div>

        <div className="space-y-1">
          <label className="text-sm font-medium">{t('teacherId')}</label>
          <input
            className="w-full rounded border px-3 py-2 text-sm"
            value={teacherId}
            readOnly
          />
          <p className="text-xs text-slate-500">{t('teacherIdHelp')}</p>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3">
          <input type="checkbox" checked={isPublished} onChange={event => setIsPublished(event.target.checked)} className="mt-1 size-4 accent-primary" />
          <span><span className="block text-sm font-medium">{t('publishingLabel')}</span><span className="text-xs text-muted-foreground">{isPublished ? t('publishedHelp') : t('draftHelp')}</span></span>
        </label>

        <FormActions
          submitLabel={t('submit')}
          submittingLabel={t('creating')}
          submitting={submitting}
          disabled={!teacherId}
          onCancel={() => router.push('/teacher/courses')}
        />
      </form>
    </section>
  )
}
