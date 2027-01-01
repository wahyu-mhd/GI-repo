'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import type { Course, Stage } from '@/lib/mockData'
import { apiPut } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

type Props = {
  course: Course
}

export function EditCourseForm({ course }: Props) {
  const t = useTranslations('teacher.courseDetail.edit')
  const tStage = useTranslations('teacher.courseDetail.stage')
  const router = useRouter()
  const [title, setTitle] = useState(course.title)
  const [description, setDescription] = useState(course.description)
  const [grade, setGrade] = useState<number>(course.grade)
  const [stage, setStage] = useState<Stage>(course.stage)
  const [isPublished, setIsPublished] = useState(course.isPublished ?? false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const stageOptions: { value: Stage; label: string }[] = [
    { value: 'elementary', label: tStage('elementary') },
    { value: 'junior', label: tStage('junior') },
    { value: 'senior', label: tStage('senior') },
  ]

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    setSuccess(false)
    try {
      const res = await apiPut(`/api/courses/${course.id}`, {
        title,
        description,
        grade: Number(grade),
        stage,
        isPublished,
      })
      if (!res.ok) {
        const detail = await res.json().catch(() => null)
        throw new Error(detail?.error || t('updateError'))
      }
      setSuccess(true)
      router.refresh()
    } catch (err) {
      console.error(err)
      setError(err instanceof Error ? err.message : t('saveError'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
        <CardTitle>{t('title')}</CardTitle>
        {success && <span className="text-xs text-green-600">{t('saved')}</span>}
        </div>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="space-y-3 text-sm">
        <div className="space-y-1">
          <label className="text-xs text-slate-600">{t('titleLabel')}</label>
          <Input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-slate-600">{t('descriptionLabel')}</label>
          <Textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={3}
          />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs text-slate-600">{t('gradeLabel')}</label>
            <Input
              type="number"
              min={1}
              max={12}
              value={grade}
              onChange={e => setGrade(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-slate-600">{t('stageLabel')}</label>
            <select
              value={stage}
              onChange={e => setStage(e.target.value as Stage)}
              className="w-full rounded border px-3 py-2"
            >
              {stageOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3">
          <input type="checkbox" checked={isPublished} onChange={event => setIsPublished(event.target.checked)} className="mt-1 size-4 accent-primary" />
          <span><span className="block font-medium">{t('publishingLabel')}</span><span className="text-xs text-muted-foreground">{isPublished ? t('publishedHelp') : t('draftHelp')}</span></span>
        </label>
      </div>
      <div className="flex justify-end pt-1">
        <Button
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? t('saving') : t('save')}
        </Button>
      </div>
      </CardContent>
    </Card>
  )
}
