// app/student/courses/[courseId]/page.tsx
'use client'

import { use, useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowRight, BookOpen, CheckCircle2, ClipboardList, MessageCircle, MessageSquare } from 'lucide-react'
import { Link } from '@/navigation'
import { Course, Lesson, Module, Quiz } from '@/lib/mockData'
import { CourseAnnouncements } from '@/components/announcements/CourseAnnouncements'
import { CourseQuestions } from '@/components/questions/CourseQuestions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState, ErrorState } from '@/components/ui/feedback-state'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/layouts/PageHeader'
import { apiGet, apiPut } from '@/lib/api'

type Props = { params: Promise<{ courseId: string }> }
type Enrollment = { id: string; courseId: string; studentId: string }
type Feedback = {
  id: string
  courseId: string
  studentId: string
  teacherName: string
  message: string
  createdAt: string
  read: boolean
  readAt?: string
}

export default function StudentCourseDetailPage({ params }: Props) {
  const { courseId } = use(params)
  const t = useTranslations('student.course')
  const [course, setCourse] = useState<Course | null>(null)
  const [modules, setModules] = useState<Module[]>([])
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [feedback, setFeedback] = useState<Feedback[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [authorized, setAuthorized] = useState(false)
  const [viewerName, setViewerName] = useState('')
  const [studentId, setStudentId] = useState<string | null>(null)
  const [moduleQuery, setModuleQuery] = useState('')
  const [quizQuery, setQuizQuery] = useState('')
  const [feedbackQuery, setFeedbackQuery] = useState('')

  useEffect(() => {
    const loadIdentity = async () => {
      const response = await apiGet('/api/auth/me', { cache: 'no-store' })
      if (!response.ok) throw new Error('Authentication required')
      const context = await response.json()
      setStudentId(context.user.id)
      setViewerName(context.profile.displayName)
    }
    loadIdentity().catch(loadError => {
      console.error(loadError)
      setError(t('loadError'))
      setLoading(false)
    })
  }, [t])

  useEffect(() => {
    if (!studentId) return
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const [courseRes, enrollRes, modulesRes, lessonsRes, quizzesRes] = await Promise.all([
          apiGet(`/api/courses/${courseId}`, { cache: 'no-store' }),
          apiGet('/api/enrollments', { cache: 'no-store' }),
          apiGet(`/api/courses/${courseId}/modules`, { cache: 'no-store' }),
          apiGet(`/api/courses/${courseId}/lessons`, { cache: 'no-store' }),
          apiGet(`/api/courses/${courseId}/quizzes`, { cache: 'no-store' }),
        ])
        if (courseRes.status === 404) {
          setError(t('notFound'))
          return
        }
        if (![courseRes, enrollRes, modulesRes, lessonsRes, quizzesRes].every(response => response.ok)) {
          throw new Error('Failed to load course data')
        }

        const courseData = (await courseRes.json()) as Course
        const enrollments = (await enrollRes.json()) as Enrollment[]
        if (!enrollments.some(enrollment => enrollment.courseId === courseData.id && enrollment.studentId === studentId)) {
          setError(t('notEnrolled'))
          return
        }

        const modulesData = (await modulesRes.json()) as Module[]
        modulesData.sort((left, right) => (left.order ?? 0) - (right.order ?? 0))
        setCourse(courseData)
        setModules(modulesData)
        setLessons((await lessonsRes.json()) as Lesson[])
        setQuizzes((await quizzesRes.json()) as Quiz[])
        setAuthorized(true)

        const feedbackRes = await apiGet(`/api/feedback?studentId=${studentId}&courseId=${courseId}`, { cache: 'no-store' })
        if (feedbackRes.ok) {
          const feedbackData = (await feedbackRes.json()) as Feedback[]
          setFeedback(feedbackData.sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()))
        }
      } catch (loadError) {
        console.error(loadError)
        setError(t('loadError'))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [courseId, studentId, t])

  const visibleFeedback = feedback.filter(item => !item.read || !item.readAt || Date.now() - new Date(item.readAt).getTime() < 12 * 60 * 60 * 1000)
  const lessonsByModule = useMemo(() => {
    const map = new Map<string, Lesson[]>()
    lessons.forEach(lesson => map.set(lesson.moduleId, [...(map.get(lesson.moduleId) ?? []), lesson]))
    return map
  }, [lessons])
  const filteredModules = useMemo(() => {
    const normalized = moduleQuery.trim().toLowerCase()
    return modules.reduce((result, module) => {
      const moduleLessons = lessonsByModule.get(module.id) ?? []
      const moduleMatches = !normalized || module.title.toLowerCase().includes(normalized)
      const matchingLessons = moduleMatches ? moduleLessons : moduleLessons.filter(lesson => lesson.title.toLowerCase().includes(normalized))
      if (moduleMatches || matchingLessons.length > 0) result.push({ module, lessons: matchingLessons })
      return result
    }, [] as { module: Module; lessons: Lesson[] }[])
  }, [lessonsByModule, moduleQuery, modules])
  const filteredQuizzes = useMemo(() => {
    const normalized = quizQuery.trim().toLowerCase()
    if (!normalized) return quizzes
    return quizzes.filter(quiz => [quiz.title, quiz.description].filter(Boolean).join(' ').toLowerCase().includes(normalized))
  }, [quizQuery, quizzes])
  const filteredFeedback = useMemo(() => {
    const normalized = feedbackQuery.trim().toLowerCase()
    if (!normalized) return visibleFeedback
    return visibleFeedback.filter(item => [item.teacherName, item.message].join(' ').toLowerCase().includes(normalized))
  }, [feedbackQuery, visibleFeedback])

  const markAsRead = async (id: string) => {
    try {
      const response = await apiPut(`/api/feedback/${id}`, { read: true })
      if (!response.ok) return
      const updated = (await response.json()) as Feedback
      setFeedback(previous => previous.map(item => item.id === id ? updated : item))
    } catch {
      // A read receipt is non-blocking for the student experience.
    }
  }

  if (loading) return <section className="space-y-4"><p className="text-sm text-muted-foreground">{t('loading')}</p></section>
  if (error || !authorized || !course || !studentId) {
    return <section className="space-y-4"><ErrorState title={error ?? t('notAuthorized')} description={t('back')} /><Link href="/student/courses" className="text-sm text-primary hover:underline">{t('back')}</Link></section>
  }

  const sectionLinks = [
    { href: '#overview', label: t('overviewTab'), icon: BookOpen },
    { href: '#modules', label: t('modulesTab'), icon: BookOpen },
    { href: '#quizzes', label: t('quizzesTab'), icon: ClipboardList },
    { href: '#discussions', label: t('discussionsTab'), icon: MessageCircle },
    { href: '#feedback', label: t('feedbackTab'), icon: MessageSquare },
  ]

  return (
    <section className="space-y-8">
      <PageHeader title={course.title} description={course.description} />
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><span>{t('teacher', { name: course.teacherName })}</span><span>•</span><Link href="/student/courses" className="text-primary hover:underline">{t('back')}</Link></div>

      <nav aria-label={t('sectionNavigation')} className="sticky top-0 z-10 -mx-2 flex gap-1 overflow-x-auto rounded-xl border bg-background/95 p-2 shadow-sm backdrop-blur">
        {sectionLinks.map(({ href, label, icon: Icon }) => <a key={href} href={href} className="flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"><Icon className="size-4" />{label}</a>)}
      </nav>

      <div id="overview" className="scroll-mt-24 space-y-4">
        <div><h2 className="text-xl font-semibold tracking-tight">{t('overviewHeading')}</h2><p className="text-sm text-muted-foreground">{t('overviewDescription')}</p></div>
        <Card><CardContent className="grid gap-4 p-6 sm:grid-cols-3"><Link href="#modules" className="rounded-xl border p-4 hover:border-primary"><BookOpen className="mb-2 size-5 text-primary" /><p className="font-medium">{t('modulesTab')}</p><p className="text-sm text-muted-foreground">{t('moduleCount', { count: modules.length })}</p></Link><Link href="#quizzes" className="rounded-xl border p-4 hover:border-primary"><ClipboardList className="mb-2 size-5 text-primary" /><p className="font-medium">{t('quizzesTab')}</p><p className="text-sm text-muted-foreground">{t('quizCount', { count: quizzes.length })}</p></Link><Link href="#discussions" className="rounded-xl border p-4 hover:border-primary"><MessageCircle className="mb-2 size-5 text-primary" /><p className="font-medium">{t('discussionsTab')}</p><p className="text-sm text-muted-foreground">{t('askQuestion')}</p></Link></CardContent></Card>
        <CourseAnnouncements courseId={course.id} viewerName={viewerName} />
      </div>

      <div id="modules" className="scroll-mt-24 space-y-4">
        <div><h2 className="text-xl font-semibold tracking-tight">{t('modulesHeading')}</h2><p className="text-sm text-muted-foreground">{t('modulesDescription')}</p></div>
        {modules.length > 0 && <Input value={moduleQuery} onChange={event => setModuleQuery(event.target.value)} placeholder={t('modulesSearchPlaceholder')} aria-label={t('modulesSearchPlaceholder')} />}
        {modules.length === 0 && <EmptyState title={t('noModules')} description={t('modulesDescription')} />}
        {modules.length > 0 && filteredModules.length === 0 && <EmptyState title={t('modulesNoResults')} description={t('modulesSearchPlaceholder')} />}
        <div className="grid gap-4 md:grid-cols-2">{filteredModules.map(({ module, lessons: moduleLessons }) => <Card key={module.id}><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle>{module.title}</CardTitle><CardDescription>{t('lessonCount', { count: moduleLessons.length })}</CardDescription></div><Badge variant={moduleLessons.length > 0 ? 'success' : 'secondary'}>{moduleLessons.length > 0 ? t('available') : t('emptyState')}</Badge></div></CardHeader><CardContent><div className="space-y-2">{moduleLessons.map(lesson => <Link key={lesson.id} href={`/student/courses/${course.id}/lessons/${lesson.id}`} className="group flex items-center justify-between rounded-lg border p-3 text-sm hover:border-primary hover:bg-primary/[0.03]"><span>{lesson.title}</span><ArrowRight className="size-4 text-muted-foreground group-hover:text-primary" /></Link>)}{moduleLessons.length === 0 && <p className="text-sm text-muted-foreground">{t('noLessons')}</p>}</div></CardContent></Card>)}</div>
      </div>

      <div id="quizzes" className="scroll-mt-24 space-y-4"><div><h2 className="text-xl font-semibold tracking-tight">{t('quizzesHeading')}</h2><p className="text-sm text-muted-foreground">{t('quizzesDescription')}</p></div>{quizzes.length > 0 && <Input value={quizQuery} onChange={event => setQuizQuery(event.target.value)} placeholder={t('quizzesSearchPlaceholder')} aria-label={t('quizzesSearchPlaceholder')} />}{quizzes.length === 0 && <EmptyState title={t('noQuizzes')} description={t('quizzesDescription')} />}{quizzes.length > 0 && filteredQuizzes.length === 0 && <EmptyState title={t('quizzesNoResults')} description={t('quizzesSearchPlaceholder')} />}<div className="grid gap-4 md:grid-cols-2">{filteredQuizzes.map(quiz => <Link key={quiz.id} href={`/student/courses/${course.id}/quizzes/${quiz.id}`} className="group"><Card className="h-full transition-shadow group-hover:shadow-md"><CardHeader><CardTitle>{quiz.title}</CardTitle>{quiz.description && <CardDescription>{quiz.description}</CardDescription>}</CardHeader><CardContent><span className="flex items-center gap-2 text-sm font-medium text-primary">{t('startQuiz')}<ArrowRight className="size-4" /></span></CardContent></Card></Link>)}</div></div>

      <div id="discussions" className="scroll-mt-24 space-y-4"><div><h2 className="text-xl font-semibold tracking-tight">{t('discussionsHeading')}</h2><p className="text-sm text-muted-foreground">{t('discussionsDescription')}</p></div><CourseQuestions courseId={course.id} viewerRole="student" viewerName={viewerName} viewerId={studentId} /></div>

      <div id="feedback" className="scroll-mt-24 space-y-4"><div><h2 className="text-xl font-semibold tracking-tight">{t('feedbackHeading')}</h2><p className="text-sm text-muted-foreground">{t('feedbackDescription')}</p></div>{visibleFeedback.length > 0 && <Input value={feedbackQuery} onChange={event => setFeedbackQuery(event.target.value)} placeholder={t('feedbackSearchPlaceholder')} aria-label={t('feedbackSearchPlaceholder')} />}{visibleFeedback.length === 0 && <EmptyState title={t('noFeedback')} description={t('feedbackDescription')} />}{visibleFeedback.length > 0 && filteredFeedback.length === 0 && <EmptyState title={t('feedbackNoResults')} description={t('feedbackSearchPlaceholder')} />}<div className="grid gap-4 md:grid-cols-2">{filteredFeedback.map(item => <Card key={item.id}><CardHeader><div className="flex items-center justify-between gap-3 text-xs text-muted-foreground"><span>{t('feedbackFrom', { name: item.teacherName })}</span><span>{new Date(item.createdAt).toLocaleDateString()}</span></div></CardHeader><CardContent><p className="text-sm">{item.message}</p>{!item.read && <Button className="mt-4" size="sm" variant="outline" onClick={() => markAsRead(item.id)}><CheckCircle2 />{t('markRead')}</Button>}</CardContent></Card>)}</div></div>
    </section>
  )
}
