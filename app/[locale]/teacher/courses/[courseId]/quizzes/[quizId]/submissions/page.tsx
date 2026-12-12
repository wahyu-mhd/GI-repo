'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { apiGet } from '@/lib/api'
import { Input } from '@/components/ui/input'

type Params = Promise<{ courseId: string; quizId: string }>

type SubmissionRow = {
  id: string
  studentId: string
  studentName: string
  earned: number
  possible: number
  submittedAt: string
}

type QuizSummary = {
  id: string
  title: string
  description?: string
}

export default function QuizSubmissionsPage({ params }: { params: Params }) {
  const { courseId, quizId } = use(params)
  const [quiz, setQuiz] = useState<QuizSummary | null>(null)
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await apiGet(`/api/quizzes/${quizId}/submissions`, { cache: 'no-store' })
        if (res.status === 404) {
          setError('Not found')
          return
        }
        if (!res.ok) throw new Error('Failed to load submissions')
        const data = (await res.json()) as { quiz: QuizSummary; submissions: SubmissionRow[] }
        setQuiz(data.quiz)
        setSubmissions(data.submissions ?? [])
      } catch (err) {
        console.error(err)
        setError('Could not load submissions.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [quizId])

  if (error === 'Not found') return notFound()
  const filteredSubmissions = submissions.filter(sub => `${sub.studentName} ${sub.studentId}`.toLowerCase().includes(search.trim().toLowerCase()))
  const average = submissions.length ? Math.round(submissions.reduce((sum, sub) => sum + (sub.possible ? sub.earned / sub.possible : 0), 0) / submissions.length * 100) : 0

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase text-slate-500">Quiz submissions</p>
          <h1 className="text-2xl font-bold">{quiz?.title || 'Quiz'}</h1>
          {quiz?.description && <p className="text-sm text-slate-600">{quiz.description}</p>}
        </div>
        <Link
          href={`/teacher/courses/${courseId}/quizzes`}
          className="text-blue-600 text-sm hover:underline"
        >
          Back to quizzes
        </Link>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading submissions...</p>}
      {error && error !== 'Not found' && <p className="text-sm text-red-600">{error}</p>}
      {!loading && submissions.length === 0 && (
        <p className="text-sm text-slate-500">No submissions yet.</p>
      )}
      {!loading && submissions.length > 0 && <><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg border bg-white p-4"><p className="text-xs text-slate-500">Submissions</p><p className="text-2xl font-bold">{submissions.length}</p></div><div className="rounded-lg border bg-white p-4"><p className="text-xs text-slate-500">Average score</p><p className="text-2xl font-bold">{average}%</p></div></div><Input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search students" aria-label="Search students" /></>}

      <div className="space-y-2">
        {filteredSubmissions.map(sub => (
          <div
            key={sub.id}
            className="flex items-center justify-between rounded-lg border bg-white p-4 shadow-sm"
          >
            <div>
              <p className="font-semibold text-sm">{sub.studentName}</p>
              <p className="text-xs text-slate-500">{sub.studentId}</p>
              <p className="text-xs text-slate-500">Submitted: {sub.submittedAt}</p>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <span className="font-semibold">
                {sub.earned} / {sub.possible} ({sub.possible ? Math.round(sub.earned / sub.possible * 100) : 0}%)
              </span>
              <Link
                href={`/teacher/students/${sub.studentId}/quizzes/${quizId}`}
                className="text-blue-600 text-xs hover:underline"
              >
                View details
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
