'use client'

import { useParams } from 'next/navigation'
import { TeacherQuizForm } from '@/components/teacher/TeacherQuizForm'

export default function EditQuizPage() {
  const { courseId, quizId } = useParams<{ courseId: string; quizId: string }>()
  return <TeacherQuizForm courseId={courseId} quizId={quizId} />
}
