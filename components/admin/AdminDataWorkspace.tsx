'use client'

import { useEffect, useMemo, useState } from 'react'
import { apiDelete, apiGet, apiPost, apiPut } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Course } from '@/lib/mockData'
import type { User, Enrollment } from '@/lib/userTypes'
import type { CourseTeacher } from '@/lib/courseTeacherStore'

type Mode = 'users' | 'courses' | 'enrolments' | 'assignments'
type Props = { mode: Mode }
const pageSize = 10

function Pager({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return <div className="flex items-center justify-between border-t pt-3 text-sm text-muted-foreground"><span>Page {page} of {pages}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button><Button size="sm" variant="outline" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</Button></div></div>
}

export function AdminDataWorkspace({ mode }: Props) {
  const [users, setUsers] = useState<User[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [enrolments, setEnrolments] = useState<Enrollment[]>([])
  const [assignments, setAssignments] = useState<CourseTeacher[]>([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [newUser, setNewUser] = useState({ role: 'student', name: '', email: '' })
  const [selectedStudent, setSelectedStudent] = useState('')
  const [selectedCourse, setSelectedCourse] = useState('')
  const [selectedTeacher, setSelectedTeacher] = useState('')
  const [editingId, setEditingId] = useState('')
  const [editingName, setEditingName] = useState('')
  const [editingEmail, setEditingEmail] = useState<string | undefined>('')

  const load = async () => {
    setLoading(true); setError('')
    try {
      const [usersResponse, coursesResponse, enrolmentsResponse, assignmentsResponse] = await Promise.all([
        apiGet('/api/superuser/teachers', { cache: 'no-store' }),
        apiGet('/api/courses', { cache: 'no-store' }),
        apiGet('/api/superuser/enrollments', { cache: 'no-store' }),
        apiGet('/api/superuser/course-teachers', { cache: 'no-store' }),
      ])
      const studentsResponse = await apiGet('/api/superuser/students', { cache: 'no-store' })
      if (![usersResponse, studentsResponse, coursesResponse, enrolmentsResponse, assignmentsResponse].every(response => response.ok)) throw new Error('Unable to load administrative data.')
      setUsers([...await usersResponse.json(), ...await studentsResponse.json()]); setCourses(await coursesResponse.json()); setEnrolments(await enrolmentsResponse.json()); setAssignments(await assignmentsResponse.json())
    } catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Unable to load administrative data.') } finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])
  useEffect(() => { setPage(1) }, [query, mode])

  const filteredUsers = useMemo(() => users.filter(user => `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(query.toLowerCase())), [users, query])
  const filteredCourses = useMemo(() => courses.filter(course => `${course.title} ${course.description} ${course.teacherName}`.toLowerCase().includes(query.toLowerCase())), [courses, query])
  const filteredEnrolments = useMemo(() => enrolments.filter(item => `${users.find(user => user.id === item.studentId)?.name ?? item.studentId} ${courses.find(course => course.id === item.courseId)?.title ?? item.courseId}`.toLowerCase().includes(query.toLowerCase())), [enrolments, users, courses, query])
  const filteredAssignments = useMemo(() => assignments.filter(item => `${users.find(user => user.id === item.teacherId)?.name ?? item.teacherId} ${courses.find(course => course.id === item.courseId)?.title ?? item.courseId}`.toLowerCase().includes(query.toLowerCase())), [assignments, users, courses, query])
  const records = (mode === 'users' ? filteredUsers : mode === 'courses' ? filteredCourses : mode === 'enrolments' ? filteredEnrolments : filteredAssignments) as Array<User & Course & Enrollment & CourseTeacher>
  const visible = records.slice((page - 1) * pageSize, page * pageSize)
  const title = mode === 'users' ? 'Users' : mode === 'courses' ? 'Courses' : mode === 'enrolments' ? 'Student enrolments' : 'Teacher assignments'

  const remove = async (path: string, label: string) => { if (!window.confirm(`Remove this ${label}? This cannot be undone.`)) return; const response = await apiDelete(path); if (!response.ok) { setError(`Unable to remove ${label}.`); return } setNotice(`${label} removed.`); await load() }
  const createUser = async () => { if (!newUser.name.trim() || !newUser.email.trim()) return setError('Name and email are required.'); const response = await apiPost('/api/superuser/users', { ...newUser, name: newUser.name.trim(), email: newUser.email.trim() }); if (!response.ok) return setError('Unable to create user.'); setNotice('Invitation created.'); setNewUser({ role: 'student', name: '', email: '' }); await load() }
  const saveUser = async () => { const response = await apiPut(`/api/superuser/users/${editingId}`, { name: editingName.trim(), email: editingEmail?.trim() ?? '' }); if (!response.ok) return setError('Unable to update user.'); setEditingId(''); setNotice('User updated.'); await load() }
  const createRelation = async () => { const path = mode === 'enrolments' ? '/api/superuser/enrollments' : '/api/superuser/course-teachers'; const body = mode === 'enrolments' ? { studentId: selectedStudent, courseId: selectedCourse } : { teacherId: selectedTeacher, courseId: selectedCourse }; const response = await apiPost(path, body); if (!response.ok) return setError(`Unable to add ${mode === 'enrolments' ? 'enrolment' : 'assignment'}.`); setNotice('Saved successfully.'); setSelectedStudent(''); setSelectedTeacher(''); setSelectedCourse(''); await load() }

  return <section className="space-y-5"><header><h1 className="text-2xl font-bold">{title}</h1><p className="text-sm text-muted-foreground">Manage routine operations without opening Supabase.</p></header>{error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}{notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}<Input value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${title.toLowerCase()}`} aria-label={`Search ${title.toLowerCase()}`} />{mode === 'users' && <Card><CardHeader><CardTitle className="text-base">Add user</CardTitle></CardHeader><CardContent className="grid gap-2 sm:grid-cols-[10rem_1fr_1fr_auto]"><select className="h-10 rounded-lg border bg-card px-3 text-sm" value={newUser.role} onChange={event => setNewUser({ ...newUser, role: event.target.value })}><option value="student">Student</option><option value="teacher">Teacher</option></select><Input placeholder="Name" value={newUser.name} onChange={event => setNewUser({ ...newUser, name: event.target.value })} /><Input placeholder="Email" type="email" value={newUser.email} onChange={event => setNewUser({ ...newUser, email: event.target.value })} /><Button onClick={() => void createUser()}>Invite</Button></CardContent></Card>}{(mode === 'enrolments' || mode === 'assignments') && <Card><CardHeader><CardTitle className="text-base">{mode === 'enrolments' ? 'Enrol student' : 'Assign teacher'}</CardTitle></CardHeader><CardContent className="flex flex-wrap gap-2"><select className="h-10 min-w-48 rounded-lg border bg-card px-3 text-sm" value={mode === 'enrolments' ? selectedStudent : selectedTeacher} onChange={event => mode === 'enrolments' ? setSelectedStudent(event.target.value) : setSelectedTeacher(event.target.value)}><option value="">Select {mode === 'enrolments' ? 'student' : 'teacher'}</option>{users.filter(user => user.role === (mode === 'enrolments' ? 'student' : 'teacher')).map(user => <option key={user.id} value={user.id}>{user.name} · {user.email}</option>)}</select><select className="h-10 min-w-48 rounded-lg border bg-card px-3 text-sm" value={selectedCourse} onChange={event => setSelectedCourse(event.target.value)}><option value="">Select course</option>{courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}</select><Button disabled={!(mode === 'enrolments' ? selectedStudent : selectedTeacher) || !selectedCourse} onClick={() => void createRelation()}>Save</Button></CardContent></Card>}<Card><CardContent className="space-y-2 pt-6">{loading && <p className="text-sm text-muted-foreground">Loading…</p>}{!loading && visible.map(record => mode === 'users' ? <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div>{editingId === record.id ? <div className="flex flex-wrap gap-2"><Input value={editingName} onChange={event => setEditingName(event.target.value)} /><Input value={editingEmail} onChange={event => setEditingEmail(event.target.value)} /></div> : <><p className="font-medium">{record.name}</p><p className="text-sm text-muted-foreground">{record.email} · {record.role}</p></>}</div><div className="flex gap-2">{editingId === record.id ? <><Button size="sm" onClick={() => void saveUser()}>Save</Button><Button size="sm" variant="outline" onClick={() => setEditingId('')}>Cancel</Button></> : <Button size="sm" variant="outline" onClick={() => { setEditingId(record.id); setEditingName(record.name); setEditingEmail(record.email) }}>Edit</Button>}<Button size="sm" variant="destructive" onClick={() => void remove(`/api/superuser/users/${record.id}`, 'user')}>Delete</Button></div></div> : mode === 'courses' ? <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{record.title}</p><p className="text-sm text-muted-foreground">{record.teacherName} · {record.isPublished ? 'Published' : 'Draft'}</p></div><Button size="sm" variant="destructive" onClick={() => void remove(`/api/superuser/courses/${record.id}`, 'course')}>Delete</Button></div> : <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div><p className="font-medium">{mode === 'enrolments' ? users.find(user => user.id === record.studentId)?.name ?? record.studentId : users.find(user => user.id === record.teacherId)?.name ?? record.teacherId}</p><p className="text-sm text-muted-foreground">{courses.find(course => course.id === record.courseId)?.title ?? record.courseId}</p></div><Button size="sm" variant="destructive" onClick={() => void remove(`/api/superuser/${mode === 'enrolments' ? 'enrollments' : 'course-teachers'}/${record.id}`, mode === 'enrolments' ? 'enrolment' : 'assignment')}>Remove</Button></div>)}{!loading && visible.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No records found.</p>}<Pager page={page} total={records.length} onChange={setPage} /></CardContent></Card></section>
}
