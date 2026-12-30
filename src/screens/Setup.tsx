// Choosing the type and length of a quiz, after picking a subject on Home.
import { useState } from 'react'
import type { Question } from '../questions/types.ts'
import { getTopics, pickQuestionIds } from '../quiz/pick.ts'
import { timeAllowed, type SessionMode } from '../quiz/session.ts'
import { formatDuration } from '../quiz/time.ts'
import { Choice, PageHeader } from './parts.tsx'

const QUIZ_SIZES = [5, 20, 50]

interface Props {
  bank: Question[]
  /** Null means every subject. */
  module: string | null
  extraTime: number
  onStart: (mode: SessionMode, ids: string[]) => void
}

export function Setup({ bank, module, extraTime, onStart }: Props) {
  const [mode, setMode] = useState<SessionMode>('practice')
  const [topic, setTopic] = useState<string | null>(null)
  const [size, setSize] = useState(QUIZ_SIZES[0]!)

  const subjectBank = module === null ? bank : bank.filter((item) => item.module === module)
  const topics = module === null ? [] : getTopics(subjectBank)
  const available = topics.find(({ key }) => key === topic)?.count ?? subjectBank.length
  const amount = Math.min(size, available)
  const questionWord = amount === 1 ? 'question' : 'questions'
  const time = formatDuration(timeAllowed(amount, extraTime))
  const extra = extraTime > 0 ? ` with ${extraTime}% extra time` : ''

  return (
    <>
      <PageHeader title={module ?? 'All subjects, mixed'} back="Home" href="#" />

      <fieldset>
        <legend>Type of quiz</legend>
        <Choice
          name="mode"
          label="Practice"
          hint="Choose from five options"
          checked={mode === 'practice'}
          onChange={() => setMode('practice')}
        />
        <Choice
          name="mode"
          label="Final Two"
          hint="Choose between the two closest options"
          checked={mode === 'finalTwo'}
          onChange={() => setMode('finalTwo')}
        />
        <Choice
          name="mode"
          label="Timed"
          hint={`${time} for ${amount} ${questionWord}${extra}, explained at the end`}
          checked={mode === 'timed'}
          onChange={() => setMode('timed')}
        />
      </fieldset>

      <fieldset className="sizes">
        <legend>Number of questions</legend>
        {QUIZ_SIZES.map((option) => (
          <Choice
            key={option}
            name="size"
            label={`${option}`}
            checked={size === option}
            onChange={() => setSize(option)}
          />
        ))}
      </fieldset>

      {topics.length > 1 && (
        <fieldset>
          <legend>Topic</legend>
          <Choice
            name="topic"
            label="All topics"
            count={subjectBank.length}
            checked={topic === null}
            onChange={() => setTopic(null)}
          />
          {topics.map(({ key, topic: name, count }) => (
            <Choice
              key={key}
              name="topic"
              label={name}
              count={count}
              checked={topic === key}
              onChange={() => setTopic(key)}
            />
          ))}
        </fieldset>
      )}

      <div className="action-bar">
        <p className="note" role="status">
          {available < size &&
            `Only ${available} ${available === 1 ? 'question is' : 'questions are'} available for this choice.`}
        </p>
        <button
          className="primary"
          disabled={available === 0}
          onClick={() => onStart(mode, pickQuestionIds(subjectBank, topic, amount))}
        >
          {available < size ? `Start with ${amount} ${questionWord}` : 'Start'}
        </button>
      </div>
    </>
  )
}
