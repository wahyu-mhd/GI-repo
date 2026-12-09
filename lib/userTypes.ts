export type UserRole = 'student' | 'teacher' | 'superuser'

export type User = {
  id: string
  name: string
  role: UserRole
  email?: string
  canManageStudents?: boolean
}

export type Enrollment = {
  id: string
  courseId: string
  studentId: string
}
