'use client'

import { useParams } from 'next/navigation'
import { TeacherLessonForm } from '@/components/teacher/TeacherLessonForm'

export default function NewLessonPage() {
  const { courseId } = useParams<{ courseId: string }>()
  return <TeacherLessonForm courseId={courseId} />
}
