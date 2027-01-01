import { createSupabaseAdminClient } from '@/lib/supabase/admin'

export type QuestionReplyVisibility = 'public' | 'private'
export type CourseQuestionReply = { message: string; visibility: QuestionReplyVisibility; teacherName: string; createdAt: string }
export type CourseQuestion = { id: string; courseId: string; studentId: string; studentName: string; message: string; createdAt: string; reply?: CourseQuestionReply; status: 'answered' | 'unanswered' }
type QuestionRow = { id: string; course_id: string; student_id: string; student_name: string; message: string; created_at: string }
type ReplyRow = { question_id: string; message: string; visibility: QuestionReplyVisibility; teacher_name: string; created_at: string }

async function mapRows(rows: QuestionRow[]): Promise<CourseQuestion[]> {
  if (!rows.length) return []
  const client = createSupabaseAdminClient()
  const { data: replies, error } = await client.from('course_question_replies').select('question_id, message, visibility, teacher_name, created_at').in('question_id', rows.map(row => row.id))
  if (error) throw new Error(`Failed to read question replies: ${error.message}`)
  const byQuestion = new Map((replies ?? []).map(reply => [reply.question_id, reply as ReplyRow]))
  return rows.map(row => {
    const reply = byQuestion.get(row.id)
    return { id: row.id, courseId: row.course_id, studentId: row.student_id, studentName: row.student_name, message: row.message, createdAt: row.created_at, status: reply ? 'answered' : 'unanswered', ...(reply ? { reply: { message: reply.message, visibility: reply.visibility, teacherName: reply.teacher_name, createdAt: reply.created_at } } : {}) }
  })
}

export async function readQuestions(): Promise<CourseQuestion[]> {
  const { data, error } = await createSupabaseAdminClient().from('course_questions').select('id, course_id, student_id, student_name, message, created_at').order('created_at', { ascending: false })
  if (error) throw new Error(`Failed to read course questions: ${error.message}`)
  return mapRows((data ?? []) as QuestionRow[])
}

export async function addQuestion(data: Omit<CourseQuestion, 'id' | 'createdAt' | 'reply' | 'status'> & { createdAt?: string }): Promise<CourseQuestion> {
  const { data: row, error } = await createSupabaseAdminClient().from('course_questions').insert({ course_id: data.courseId, student_id: data.studentId, student_name: data.studentName, message: data.message, created_at: data.createdAt ?? new Date().toISOString() }).select('id, course_id, student_id, student_name, message, created_at').single()
  if (error || !row) throw new Error(`Failed to create course question: ${error?.message ?? 'no row returned'}`)
  return (await mapRows([row as QuestionRow]))[0]
}

export async function replyToQuestion(id: string, reply: Omit<CourseQuestionReply, 'createdAt'> & { createdAt?: string }): Promise<CourseQuestion | undefined> {
  const client = createSupabaseAdminClient()
  const { data: question, error: questionError } = await client.from('course_questions').select('id, course_id, student_id, student_name, message, created_at').eq('id', id).maybeSingle()
  if (questionError) throw new Error(`Failed to read course question: ${questionError.message}`)
  if (!question) return undefined
  const { error } = await client.from('course_question_replies').upsert({ question_id: id, message: reply.message, visibility: reply.visibility, teacher_name: reply.teacherName, created_at: reply.createdAt ?? new Date().toISOString() }, { onConflict: 'question_id' })
  if (error) throw new Error(`Failed to reply to course question: ${error.message}`)
  return (await mapRows([question as QuestionRow]))[0]
}

export async function getQuestionsByCourse(courseId: string): Promise<CourseQuestion[]> {
  const { data, error } = await createSupabaseAdminClient().from('course_questions').select('id, course_id, student_id, student_name, message, created_at').eq('course_id', courseId).order('created_at', { ascending: false })
  if (error) throw new Error(`Failed to read course questions: ${error.message}`)
  return mapRows((data ?? []) as QuestionRow[])
}

export async function getQuestionsForStudentCourse(studentId: string, courseId: string): Promise<CourseQuestion[]> {
  const questions = await getQuestionsByCourse(courseId)
  return questions.filter(question => question.studentId === studentId || question.reply?.visibility === 'public')
}

export async function getQuestionById(id: string): Promise<CourseQuestion | undefined> {
  const { data, error } = await createSupabaseAdminClient().from('course_questions').select('id, course_id, student_id, student_name, message, created_at').eq('id', id).maybeSingle()
  if (error) throw new Error(`Failed to read course question: ${error.message}`)
  return data ? (await mapRows([data as QuestionRow]))[0] : undefined
}
