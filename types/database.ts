/** Generated-schema-compatible types for the versioned Supabase migrations. */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]
type Table<R> = { Row: R; Insert: Partial<R>; Update: Partial<R>; Relationships: [] }
type Id = string

export type Database = {
  public: {
    Tables: {
      profiles: Table<{ id: Id; display_name: string; role: 'student' | 'teacher' | 'superuser'; can_manage_students: boolean; created_at: string; updated_at: string }>
      courses: Table<{ id: Id; title: string; description: string; teacher_id: Id | null; teacher_name: string; stage: 'elementary' | 'junior' | 'senior' | string | null; grade: number | string | null; subject: 'math' | 'english' | 'science' | 'indonesian' | 'physics' | 'chemistry' | 'biology' | 'others' | string | null; is_published: boolean; created_at: string; updated_at: string }>
      course_teachers: Table<{ id: Id; course_id: Id; teacher_id: Id; created_at: string }>
      enrollments: Table<{ id: Id; course_id: Id; student_id: Id; created_at: string }>
      modules: Table<{ id: Id; course_id: Id; title: string; sort_order: number; created_at: string; updated_at: string }>
      lessons: Table<{ id: Id; module_id: Id; title: string; content: string; video_url: string | null; pdf_url: string | null; sort_order: number; created_at: string; updated_at: string }>
      quizzes: Table<{ id: Id; course_id: Id; title: string; description: string; max_attempts: number; time_limit_minutes: number | null; available_from: string | null; available_until: string | null; show_score_to_student: boolean; show_correct_answers_to_student: boolean; created_at: string; updated_at: string }>
      quiz_attempts: Table<{ id: Id; quiz_id: Id; student_id: Id; started_at: string; expires_at: string | null; submitted_at: string | null }>
      quiz_questions: Table<{ id: Id; quiz_id: Id; question_text: string; question_type: 'single' | 'multiple' | 'short' | 'long'; choices: Json; correct_index: number | null; correct_indices: Json; expected_answer: string | null; explanation: string | null; correct_points: number; wrong_points: number; skip_points: number; sort_order: number; created_at: string; updated_at: string }>
      quiz_submissions: Table<{ id: Id; quiz_id: Id; course_id: Id; student_id: Id; earned: number; possible: number; attempt_number: number; submitted_at: string }>
      quiz_submission_responses: Table<{ id: Id; submission_id: Id; question_id: Id; question_text: string; question_type: 'single' | 'multiple' | 'short' | 'long'; selected_index: number | null; selected_indices: Json; answer_text: string | null; is_correct: boolean | null; correct_index: number | null; correct_indices: Json; choices: Json }>
      student_progress: Table<{ id: Id; student_id: Id; course_id: Id; started_at: string | null; updated_at: string; completed_lessons: number; total_lessons: number; last_lesson_id: string | null; last_quiz_id: string | null; percent_complete: number }>
      feedback: Table<{ id: Id; course_id: Id; student_id: Id; teacher_name: string; message: string; read: boolean; read_at: string | null; created_at: string }>
      course_questions: Table<{ id: Id; course_id: Id; student_id: Id; student_name: string; message: string; created_at: string }>
      course_question_replies: Table<{ id: Id; question_id: Id; message: string; visibility: 'public' | 'private'; teacher_name: string; created_at: string }>
      announcements: Table<{ id: Id; course_id: Id; author_id: Id | null; author_name: string; message: string; created_at: string }>
      announcement_comments: Table<{ id: Id; announcement_id: Id; author_id: Id | null; author_name: string; message: string; created_at: string }>
      news: Table<{ id: Id; title: string; excerpt: string; image: string | null; href: string | null; tag: string | null; date: string; content: string; created_at: string; updated_at: string }>
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      app_role: 'student' | 'teacher' | 'superuser'
      course_stage: 'elementary' | 'junior' | 'senior'
      course_subject: 'math' | 'english' | 'science' | 'indonesian' | 'physics' | 'chemistry' | 'biology' | 'others'
      question_type: 'single' | 'multiple' | 'short' | 'long'
      reply_visibility: 'public' | 'private'
    }
    CompositeTypes: Record<string, never>
  }
}
