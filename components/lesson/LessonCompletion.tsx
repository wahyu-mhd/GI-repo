'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { apiGet, apiPut } from '@/lib/api'
import { Button } from '@/components/ui/button'

type ProgressRecord = {
  id?: string
  courseId: string
  completedLessons: number
  totalLessons: number
  lastLessonId?: string
  percentComplete?: number
}

type Props = {
  courseId: string
  lessonId: string
  totalLessons: number
}

export function LessonCompletion({ courseId, lessonId, totalLessons }: Props) {
  const t = useTranslations('student.lesson')
  const [progress, setProgress] = useState<ProgressRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    apiGet(`/api/progress?courseId=${encodeURIComponent(courseId)}`, { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Failed to load progress')
        const records = (await response.json()) as ProgressRecord[]
        if (active) setProgress(records[0] ?? null)
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => { active = false }
  }, [courseId])

  const isComplete = progress?.lastLessonId === lessonId && (progress.completedLessons ?? 0) > 0

  const markComplete = async () => {
    if (isComplete || saving) return
    setSaving(true)
    setError(false)
    const completedLessons = Math.min(totalLessons, (progress?.completedLessons ?? 0) + 1)
    const percentComplete = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0
    try {
      const response = await apiPut('/api/progress', {
        id: progress?.id,
        courseId,
        completedLessons,
        totalLessons,
        lastLessonId: lessonId,
        percentComplete,
      })
      if (!response.ok) throw new Error('Failed to save progress')
      setProgress((await response.json()) as ProgressRecord)
    } catch {
      setError(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button type="button" onClick={markComplete} disabled={saving || isComplete} variant={isComplete ? 'secondary' : 'default'}>
        <CheckCircle2 />
        {saving ? t('saving') : isComplete ? t('completed') : t('markComplete')}
      </Button>
      {error && <p className="text-sm text-destructive">{t('completionError')}</p>}
    </div>
  )
}
