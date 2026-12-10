'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { apiDelete } from '@/lib/api'

type Props = {
  quizId: string
}

export function DeleteQuizButton({ quizId }: Props) {
  const t = useTranslations('teacher.courseDetail.quizzesPage')
  const router = useRouter()
  const [pendingTransition, startTransition] = useTransition()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    setLoading(true)
    try {
      const res = await apiDelete(`/api/quizzes/${quizId}`)
      if (!res.ok) throw new Error('Failed to delete quiz')
      startTransition(() => router.refresh())
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <ConfirmDialog
      trigger={(
        <Button
          type="button"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          disabled={loading || pendingTransition}
        >
          {loading || pendingTransition ? t('deleting') : t('delete')}
        </Button>
      )}
      title={t('delete')}
      description="This action cannot be undone. The quiz and its submissions will be removed."
      confirmLabel={t('delete')}
      destructive
      pending={loading || pendingTransition}
      onConfirm={handleDelete}
    />
  )
}
