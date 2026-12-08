import { createSupabaseAdminClient } from '@/lib/supabase/admin'

export type CourseTeacher = { id: string; courseId: string; teacherId: string }
type AssignmentRow = { id: string; course_id: string; teacher_id: string }
function map(row: AssignmentRow): CourseTeacher { return { id: row.id, courseId: row.course_id, teacherId: row.teacher_id } }

export async function readCourseTeachers(): Promise<CourseTeacher[]> {
  const { data, error } = await createSupabaseAdminClient().from('course_teachers').select('id, course_id, teacher_id')
  if (error) throw new Error(`Failed to read course teachers: ${error.message}`)
  return (data ?? []).map(map)
}

export async function addCourseTeacher(courseId: string, teacherId: string): Promise<CourseTeacher> {
  const { data, error } = await createSupabaseAdminClient().from('course_teachers').upsert({ course_id: courseId, teacher_id: teacherId }, { onConflict: 'course_id,teacher_id' }).select('id, course_id, teacher_id').single()
  if (error || !data) throw new Error(`Failed to assign course teacher: ${error?.message ?? 'no row returned'}`)
  return map(data)
}

export async function deleteCourseTeacher(id: string): Promise<boolean> {
  const { data, error } = await createSupabaseAdminClient().from('course_teachers').delete().eq('id', id).select('id').maybeSingle()
  if (error) throw new Error(`Failed to delete course teacher: ${error.message}`)
  return Boolean(data)
}

export async function getTeachersForCourse(courseId: string): Promise<CourseTeacher[]> {
  const { data, error } = await createSupabaseAdminClient().from('course_teachers').select('id, course_id, teacher_id').eq('course_id', courseId)
  if (error) throw new Error(`Failed to read course teachers: ${error.message}`)
  return (data ?? []).map(map)
}
