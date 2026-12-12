'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RichTextEditor } from '@/components/editor/RichTextEditor'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export type QuizQuestionDraft = {
  id?: string
  type: 'single' | 'multiple' | 'short' | 'long'
  text: string
  explanation: string
  choices: string[]
  correctIndex?: number
  correctIndices: number[]
  expectedAnswer: string
  correctPoints: number
  wrongPoints: number
  skipPoints: number
}

type Props = { question: QuizQuestionDraft; index: number; onChange: (question: QuizQuestionDraft) => void; onRemove: () => void }

export function QuizQuestionEditor({ question, index, onChange, onRemove }: Props) {
  const update = (patch: Partial<QuizQuestionDraft>) => onChange({ ...question, ...patch })
  const toggleCorrect = (choiceIndex: number) => {
    if (question.type === 'single') return update({ correctIndex: choiceIndex })
    const selected = new Set(question.correctIndices)
    if (selected.has(choiceIndex)) selected.delete(choiceIndex)
    else selected.add(choiceIndex)
    update({ correctIndices: [...selected].sort((a, b) => a - b) })
  }
  return <Card className="border-border/70"><CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle className="text-base">Question {index + 1}</CardTitle><Button type="button" variant="ghost" size="sm" onClick={onRemove}>Remove</Button></CardHeader><CardContent className="space-y-4"><div className="grid gap-3 md:grid-cols-[1fr_12rem]"><div><label className="mb-1 block text-sm font-medium">Question text</label><RichTextEditor value={question.text} onChange={text => update({ text })} placeholder="Write the question" /></div><div><label className="mb-1 block text-sm font-medium">Question type</label><select className="border-input bg-card h-10 w-full rounded-lg border px-3 text-sm" value={question.type} onChange={event => update({ type: event.target.value as QuizQuestionDraft['type'], correctIndex: undefined, correctIndices: [] })}><option value="single">Single choice</option><option value="multiple">Multiple choice</option><option value="short">Short answer</option><option value="long">Long answer</option></select></div></div>{(question.type === 'single' || question.type === 'multiple') && <div className="space-y-2"><p className="text-sm font-medium">Choices and correct answer</p>{question.choices.map((choice, choiceIndex) => <div className="flex items-center gap-2" key={choiceIndex}><input type={question.type === 'single' ? 'radio' : 'checkbox'} name={`correct-${question.id ?? index}`} checked={question.type === 'single' ? question.correctIndex === choiceIndex : question.correctIndices.includes(choiceIndex)} onChange={() => toggleCorrect(choiceIndex)} aria-label={`Mark choice ${choiceIndex + 1} correct`} /><Input value={choice} onChange={event => { const choices = [...question.choices]; choices[choiceIndex] = event.target.value; update({ choices }) }} placeholder={`Choice ${choiceIndex + 1}`} /><Button type="button" variant="ghost" size="sm" onClick={() => update({ choices: question.choices.filter((_, i) => i !== choiceIndex), correctIndex: undefined, correctIndices: [] })}>Remove</Button></div>)}<Button type="button" variant="outline" size="sm" onClick={() => update({ choices: [...question.choices, ''] })}>Add choice</Button></div>}{(question.type === 'short' || question.type === 'long') && <div><label className="mb-1 block text-sm font-medium">Expected answer</label><RichTextEditor value={question.expectedAnswer} onChange={expectedAnswer => update({ expectedAnswer })} placeholder="Optional model answer" /></div>}<div className="grid gap-3 sm:grid-cols-3">{([['correctPoints', 'Correct points'], ['wrongPoints', 'Wrong points'], ['skipPoints', 'Unanswered points']] as const).map(([key, label]) => <label key={key} className="text-sm font-medium">{label}<Input className="mt-1" type="number" min={0} value={question[key]} onChange={event => update({ [key]: Math.max(0, Number(event.target.value)) } as Partial<QuizQuestionDraft>)} /></label>)}</div><div><label className="mb-1 block text-sm font-medium">Explanation</label><RichTextEditor value={question.explanation} onChange={explanation => update({ explanation })} placeholder="Optional explanation shown after grading" /></div></CardContent></Card>
}
