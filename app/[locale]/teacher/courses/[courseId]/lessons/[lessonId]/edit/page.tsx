'use client'

import { useParams } from 'next/navigation'
import { TeacherLessonForm } from '@/components/teacher/TeacherLessonForm'

export default function EditLessonPage() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>()
  return <TeacherLessonForm courseId={courseId} lessonId={lessonId} />
}
