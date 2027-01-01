'use client'

import { use, useCallback, useEffect, useMemo, useState } from 'react'
import { notFound } from 'next/navigation'
import { Link } from '@/navigation'
import type { Course, Quiz, QuizQuestion, QuizSubmission } from '@/lib/mockData'
import { LessonContent } from '@/components/lesson/LessonContent'
import { apiGet, apiPost } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type Props = { params: Promise<{ courseId: string; quizId: string }> }
type Answer = number | number[] | string | null
type Attempt = { id: string; expires_at: string | null }
type Loaded = { quiz: Quiz; questions: QuizQuestion[]; attempt: Attempt }

const formatTime = (seconds: number | null) => seconds === null ? '' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
const recoveryKey = (quizId: string, attemptId: string) => `quiz-answers:${quizId}:${attemptId}`

export default function QuizPage({ params }: Props) {
  const { courseId, quizId } = use(params)
  const [course, setCourse] = useState<Course | null>(null)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [current, setCurrent] = useState(0)
  const [submission, setSubmission] = useState<QuizSubmission | null>(null)
  const [seconds, setSeconds] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([apiGet(`/api/courses/${courseId}`, { cache: 'no-store' }), apiGet(`/api/quizzes/${quizId}`, { cache: 'no-store' })]).then(async ([courseResponse, quizResponse]) => {
      if (courseResponse.status === 404 || quizResponse.status === 404) throw new Error('not-found')
      if (!courseResponse.ok || !quizResponse.ok) throw new Error('Unable to load quiz')
      const courseData = await courseResponse.json() as Course
      const quizData = await quizResponse.json() as Loaded
      setCourse(courseData); setLoaded(quizData); setAnswers(() => {
        if (typeof window !== 'undefined' && quizData.attempt) { try { const saved = JSON.parse(localStorage.getItem(recoveryKey(quizId, quizData.attempt.id)) ?? 'null') as Answer[] | null; if (Array.isArray(saved) && saved.length === quizData.questions.length) return saved } catch { /* discard invalid recovery data */ } }
        return quizData.questions.map(() => null)
      })
      setSeconds(quizData.attempt?.expires_at ? Math.max(0, Math.ceil((new Date(quizData.attempt.expires_at).getTime() - Date.now()) / 1000)) : null)
    }).catch(err => setError(err instanceof Error && err.message === 'not-found' ? 'not-found' : 'Unable to load quiz')).finally(() => setLoading(false))
  }, [courseId, quizId])

  const submit = useCallback(async () => {
    if (!loaded || !loaded.attempt || submitting || submission) return
    setSubmitting(true); setError('')
    const response = await apiPost(`/api/students/${loaded.quiz.courseId}/quizzes/${quizId}/submission`, { answers, attemptId: loaded.attempt.id })
    if (!response.ok) { const detail = await response.json().catch(() => null); setError(detail?.error ?? 'Unable to submit quiz'); setSubmitting(false); return }
    setSubmission(await response.json() as QuizSubmission); localStorage.removeItem(recoveryKey(quizId, loaded.attempt.id)); setSubmitting(false)
  }, [answers, loaded, quizId, submission, submitting])
  useEffect(() => { if (!loaded?.attempt || submission || seconds === null) return; const timer = window.setInterval(() => setSeconds(value => { if (value === null || value <= 1) { window.clearInterval(timer); void submit(); return 0 } return value - 1 }), 1000); return () => window.clearInterval(timer) }, [loaded?.attempt, seconds, submission, submit])
  useEffect(() => { if (loaded?.attempt && !submission && typeof window !== 'undefined') localStorage.setItem(recoveryKey(quizId, loaded.attempt.id), JSON.stringify(answers)) }, [answers, loaded?.attempt, quizId, submission])

  const question = loaded?.questions[current]
  const answeredCount = useMemo(() => answers.filter(answer => Array.isArray(answer) ? answer.length > 0 : answer !== null && answer !== '').length, [answers])
  const setAnswer = (answer: Answer) => setAnswers(previous => previous.map((value, index) => index === current ? answer : value))

  if (loading) return <p className="text-sm text-muted-foreground">Loading quiz…</p>
  if (error === 'not-found' || !course || !loaded) return notFound()
  if (error && !question) return <p role="alert" className="text-sm text-destructive">{error}</p>
  const canShowAnswers = loaded.quiz.showCorrectAnswersToStudent !== false
  const response = submission?.responses.find(item => item.questionId === question?.id) as (QuizSubmission['responses'][number] & { explanation?: string }) | undefined

  return <section className="mx-auto max-w-4xl space-y-5"><Link href={`/student/courses/${courseId}`} className="text-sm text-primary hover:underline">Back to course</Link><header className="space-y-1"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">{loaded.quiz.title}</h1><p className="text-sm text-muted-foreground">Question {current + 1} of {loaded.questions.length} · {answeredCount} answered</p></div>{seconds !== null && <div className={`rounded-lg border px-4 py-2 text-center ${seconds < 60 ? 'border-destructive text-destructive' : ''}`}><div className="text-xs uppercase tracking-wide text-muted-foreground">Time remaining</div><div className="font-mono text-xl font-semibold">{submission ? 'Finished' : formatTime(seconds)}</div></div>}</div>{loaded.quiz.description && <p className="text-sm text-muted-foreground">{loaded.quiz.description}</p>}</header>{!submission && <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${((current + 1) / loaded.questions.length) * 100}%` }} /></div>}<div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_13rem]"><Card><CardHeader><CardTitle className="text-base">Question {current + 1}</CardTitle></CardHeader><CardContent className="space-y-5">{question && <><LessonContent content={question.questionText} />{(question.type === 'single' || question.type === 'multiple') && <div className="space-y-2">{(question.choices ?? []).map((choice, index) => { const selected = Array.isArray(answers[current]) ? (answers[current] as number[]).includes(index) : answers[current] === index; const correct = submission && canShowAnswers && (question.type === 'single' ? response?.correctIndex === index : response?.correctIndices?.includes(index)); return <button key={index} type="button" disabled={Boolean(submission)} onClick={() => question.type === 'single' ? setAnswer(index) : setAnswer([...(Array.isArray(answers[current]) ? answers[current] as number[] : []), index].filter((value, position, values) => values.indexOf(value) === position && !(selected && value === index)).sort((a, b) => a - b))} className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left text-sm ${selected ? 'border-primary bg-primary/10' : ''} ${correct ? 'border-green-500 bg-green-50 dark:bg-green-950/30' : ''}`}><span className="size-4 rounded-full border" />{choice}</button> })}</div>}{(question.type === 'short' || question.type === 'long') && <textarea disabled={Boolean(submission)} value={typeof answers[current] === 'string' ? answers[current] : ''} onChange={event => setAnswer(event.target.value)} className="min-h-28 w-full rounded-lg border bg-background p-3 text-sm" placeholder="Write your answer" />}{submission && canShowAnswers && question.explanation && <div className="rounded-lg border bg-muted/40 p-3 text-sm"><p className="mb-2 font-semibold">Explanation</p><LessonContent content={question.explanation} /></div>}{submission && !canShowAnswers && <p className="text-sm text-muted-foreground">Correct answers and explanations are hidden for this quiz.</p>}</>}</CardContent></Card><Card className="h-fit"><CardHeader><CardTitle className="text-sm">Questions</CardTitle></CardHeader><CardContent className="grid grid-cols-5 gap-2 lg:grid-cols-3">{loaded.questions.map((item, index) => <button key={item.id} type="button" onClick={() => setCurrent(index)} className={`size-9 rounded-md border text-sm ${index === current ? 'border-primary bg-primary text-primary-foreground' : answers[index] !== null ? 'border-green-500' : ''}`} aria-label={`Go to question ${index + 1}`}>{index + 1}</button>)}</CardContent></Card></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}{!submission ? <div className="flex flex-wrap justify-between gap-2"><Button type="button" variant="outline" disabled={current === 0} onClick={() => setCurrent(value => value - 1)}>Previous</Button><div className="flex gap-2"><Button type="button" variant="outline" disabled={current === loaded.questions.length - 1} onClick={() => setCurrent(value => value + 1)}>Next</Button><Button type="button" disabled={submitting} onClick={() => void submit()}>{submitting ? 'Submitting…' : 'Submit quiz'}</Button></div></div> : <Card><CardContent className="pt-6"><p className="font-semibold">{loaded.quiz.showScoreToStudent === false ? 'Your submission was recorded.' : `Score: ${submission.earned} / ${submission.possible}`}</p></CardContent></Card>}</section>
}
