'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useRouter } from '@/navigation'
import { apiGet, apiPost, apiPut } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LessonContent } from '@/components/lesson/LessonContent'
import { QuizQuestionDraft, QuizQuestionEditor } from './QuizQuestionEditor'

type Props = { courseId: string; quizId?: string }
type QuizDraft = { title: string; description: string; maxAttempts: number | ''; timeLimitMinutes: number | ''; availableFrom: string; availableUntil: string; showScoreToStudent: boolean; showCorrectAnswersToStudent: boolean }
type LoadedQuiz = { quiz: { title: string; description?: string; maxAttempts?: number; timeLimitMinutes?: number; availableFrom?: string; availableUntil?: string; showScoreToStudent?: boolean; showCorrectAnswersToStudent?: boolean }; questions: Array<QuizQuestionDraft & { questionText?: string }> }

const emptyQuestion = (): QuizQuestionDraft => ({ type: 'single', text: '', explanation: '', choices: ['', ''], correctIndices: [], expectedAnswer: '', correctPoints: 1, wrongPoints: 0, skipPoints: 0 })
const plainText = (value: string) => { try { const parsed = JSON.parse(value) as { root?: { children?: Array<{ text?: string; children?: unknown[] }> } }; const walk = (node: { text?: string; children?: unknown[] }): string => node.text ?? (node.children ?? []).map(child => walk(child as { text?: string; children?: unknown[] })).join(' '); return walk(parsed.root ?? { children: [] }).trim() } catch { return value.trim() } }
const toInputDate = (value?: string) => value ? new Date(value).toISOString().slice(0, 16) : ''

export function TeacherQuizForm({ courseId, quizId }: Props) {
  const router = useRouter()
  const editing = Boolean(quizId)
  const [draft, setDraft] = useState<QuizDraft>({ title: '', description: '', maxAttempts: 1, timeLimitMinutes: '', availableFrom: '', availableUntil: '', showScoreToStudent: true, showCorrectAnswersToStudent: true })
  const [questions, setQuestions] = useState<QuizQuestionDraft[]>([emptyQuestion()])
  const [query, setQuery] = useState('')
  const [preview, setPreview] = useState(false)
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!quizId) return
    apiGet(`/api/quizzes/${quizId}`).then(async response => {
      if (!response.ok) throw new Error('Unable to load quiz')
      const data = await response.json() as LoadedQuiz
      setDraft({ title: data.quiz.title, description: data.quiz.description ?? '', maxAttempts: data.quiz.maxAttempts ?? '', timeLimitMinutes: data.quiz.timeLimitMinutes ?? '', availableFrom: toInputDate(data.quiz.availableFrom), availableUntil: toInputDate(data.quiz.availableUntil), showScoreToStudent: data.quiz.showScoreToStudent ?? true, showCorrectAnswersToStudent: data.quiz.showCorrectAnswersToStudent ?? true })
      setQuestions(data.questions.map(question => ({ ...question, text: question.questionText ?? question.text, explanation: question.explanation ?? '', choices: question.choices ?? ['', ''], correctIndices: question.correctIndices ?? [], expectedAnswer: question.expectedAnswer ?? '', correctPoints: question.correctPoints ?? 1, wrongPoints: question.wrongPoints ?? 0, skipPoints: question.skipPoints ?? 0 })))
    }).catch(err => setError(err instanceof Error ? err.message : 'Unable to load quiz')).finally(() => setLoading(false))
  }, [quizId])

  const visibleQuestions = useMemo(() => { const normalized = query.trim().toLowerCase(); return questions.map((question, index) => ({ question, index })).filter(({ question }) => !normalized || plainText(question.text).toLowerCase().includes(normalized)) }, [questions, query])
  const save = async (event: FormEvent) => {
    event.preventDefault(); setError('')
    if (!draft.title.trim()) return setError('A quiz title is required.')
    if (!questions.length || questions.some(question => !plainText(question.text))) return setError('Every quiz question needs text.')
    if (questions.some(question => (question.type === 'single' || question.type === 'multiple') && question.choices.some(choice => !choice.trim()))) return setError('Every choice needs text.')
    if (questions.some(question => (question.type === 'single' && question.correctIndex === undefined) || (question.type === 'multiple' && !question.correctIndices.length))) return setError('Select at least one correct answer for each choice question.')
    setSaving(true)
    const payload = { title: draft.title.trim(), description: draft.description.trim(), maxAttempts: draft.maxAttempts === '' ? undefined : Number(draft.maxAttempts), timeLimitMinutes: draft.timeLimitMinutes === '' ? undefined : Number(draft.timeLimitMinutes), availableFrom: draft.availableFrom, availableUntil: draft.availableUntil, showScoreToStudent: draft.showScoreToStudent, showCorrectAnswersToStudent: draft.showCorrectAnswersToStudent, questions: questions.map(question => ({ text: question.text, type: question.type, choices: question.choices, correctIndex: question.correctIndex, correctIndices: question.correctIndices, expectedAnswer: question.expectedAnswer, explanation: question.explanation, correctPoints: question.correctPoints, wrongPoints: question.wrongPoints, skipPoints: question.skipPoints })) }
    const response = editing ? await apiPut(`/api/quizzes/${quizId}`, payload) : await apiPost(`/api/courses/${courseId}/quizzes`, payload)
    if (!response.ok) { setError('Unable to save quiz. Check the fields and try again.'); setSaving(false); return }
    router.push(`/teacher/courses/${courseId}/quizzes`); router.refresh()
  }

  if (loading) return <p className="text-sm text-muted-foreground">Loading quiz…</p>
  if (preview) return <section className="space-y-6"><div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Quiz preview</h1><Button type="button" variant="outline" onClick={() => setPreview(false)}>Back to editor</Button></div><Card><CardHeader><CardTitle>{draft.title || 'Untitled quiz'}</CardTitle><p className="text-sm text-muted-foreground">{draft.description}</p></CardHeader><CardContent><ol className="list-decimal space-y-6 pl-5">{questions.map((question, index) => <li key={question.id ?? index} className="space-y-2"><LessonContent content={question.text} />{(question.type === 'single' || question.type === 'multiple') && <ul className="list-disc space-y-1 pl-5">{question.choices.map((choice, choiceIndex) => <li key={choiceIndex}>{choice}</li>)}</ul>}{(question.type === 'short' || question.type === 'long') && <p className="text-sm text-muted-foreground">Written response</p>}</li>)}</ol></CardContent></Card></section>
  return <form onSubmit={save} className="space-y-6"><header><h1 className="text-2xl font-bold">{editing ? 'Edit quiz' : 'New quiz'}</h1><p className="text-sm text-muted-foreground">Create and edit assessments with one shared quiz form.</p></header>{error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}<Card><CardHeader><CardTitle>Details</CardTitle></CardHeader><CardContent className="space-y-4"><label className="block text-sm font-medium">Title<Input className="mt-1" value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} /></label><label className="block text-sm font-medium">Description<Textarea className="mt-1" value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label></CardContent></Card><Card><CardHeader><CardTitle>Settings</CardTitle></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Max attempts<Input className="mt-1" type="number" min={1} value={draft.maxAttempts} onChange={event => setDraft({ ...draft, maxAttempts: event.target.value === '' ? '' : Number(event.target.value) })} /></label><label className="text-sm font-medium">Time limit (minutes)<Input className="mt-1" type="number" min={1} value={draft.timeLimitMinutes} onChange={event => setDraft({ ...draft, timeLimitMinutes: event.target.value === '' ? '' : Number(event.target.value) })} /></label><label className="text-sm font-medium">Available from<Input className="mt-1" type="datetime-local" value={draft.availableFrom} onChange={event => setDraft({ ...draft, availableFrom: event.target.value })} /></label><label className="text-sm font-medium">Available until<Input className="mt-1" type="datetime-local" value={draft.availableUntil} onChange={event => setDraft({ ...draft, availableUntil: event.target.value })} /></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.showScoreToStudent} onChange={event => setDraft({ ...draft, showScoreToStudent: event.target.checked })} /> Show score to students</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.showCorrectAnswersToStudent} onChange={event => setDraft({ ...draft, showCorrectAnswersToStudent: event.target.checked })} /> Show correct answers to students</label></CardContent></Card><Card><CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle>Questions</CardTitle><div className="flex gap-2"><Input className="w-48" placeholder="Search questions" value={query} onChange={event => setQuery(event.target.value)} /><Button type="button" variant="outline" onClick={() => setPreview(true)}>Preview</Button></div></CardHeader><CardContent className="space-y-4">{visibleQuestions.map(({ question, index }) => <QuizQuestionEditor key={question.id ?? index} question={question} index={index} onChange={next => setQuestions(current => current.map((item, itemIndex) => itemIndex === index ? next : item))} onRemove={() => setQuestions(current => current.filter((_, itemIndex) => itemIndex !== index))} />)}<Button type="button" variant="outline" onClick={() => setQuestions(current => [...current, emptyQuestion()])}>Add question</Button></CardContent></Card><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create quiz'}</Button></div></form>
}
