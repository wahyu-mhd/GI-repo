'use client'

import { useParams } from 'next/navigation'
import { TeacherQuizForm } from '@/components/teacher/TeacherQuizForm'

export default function NewQuizPage() {
  const { courseId } = useParams<{ courseId: string }>()
  return <TeacherQuizForm courseId={courseId} />
}
