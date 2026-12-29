import { useState } from 'react'
import { config } from '../config.ts'
import type { Question } from '../questions/types.ts'
import { getTopics, pickQuestionIds, shuffle } from '../quiz/pick.ts'
import { MS_PER_QUESTION, type Session, type SessionMode } from '../quiz/session.ts'
import type { Stats } from '../quiz/stats.ts'
import { formatClock, formatDuration } from '../quiz/time.ts'
import { HomeExtras } from './HomeExtras.tsx'

const QUIZ_SIZES = [5, 20, 50]
const MOST_MISTAKES_AT_ONCE = 20

interface Props {
  bank: Question[]
  unfinished: Session | null
  mistakeIds: string[]
  stats: Stats
  onStart: (mode: SessionMode, ids: string[]) => void
  onResume: () => void
}

export function Home({ bank, unfinished, mistakeIds, stats, onStart, onResume }: Props) {
  const [mode, setMode] = useState<SessionMode>('practice')
  const [topic, setTopic] = useState<string | null>(null)
  const [size, setSize] = useState(QUIZ_SIZES[0]!)
  // The quiz waiting for the user to agree to end their unfinished one.
  const [waiting, setWaiting] = useState<{ mode: SessionMode; ids: string[] } | null>(null)

  const topics = getTopics(bank)
  const manyModules = new Set(topics.map(({ module }) => module)).size > 1
  const available = topics.find(({ key }) => key === topic)?.count ?? bank.length
  const amount = Math.min(size, available)
  const redoCount = Math.min(mistakeIds.length, MOST_MISTAKES_AT_ONCE)

  function begin(newMode: SessionMode, ids: string[]) {
    if (unfinished) setWaiting({ mode: newMode, ids })
    else onStart(newMode, ids)
  }

  return (
    <>
      <h1>{config.appName}</h1>

      {unfinished && (
        <section className="card" aria-labelledby="unfinished-heading">
          <h2 id="unfinished-heading">Unfinished quiz</h2>
          <p>
            You've answered {Object.keys(unfinished.answers).length} of{' '}
            {unfinished.questionIds.length}.
            {unfinished.remainingMs !== null &&
              ` The timer is paused with ${formatClock(unfinished.remainingMs)} left.`}
          </p>
          <button className="primary" onClick={onResume}>
            Carry on
          </button>
        </section>
      )}

      {mistakeIds.length > 0 && (
        <section className="card" aria-labelledby="mistakes-heading">
          <h2 id="mistakes-heading">Mistakes ({mistakeIds.length})</h2>
          <p>Get a question right twice in a row to clear it.</p>
          <button
            className="secondary"
            onClick={() => begin('practice', shuffle(mistakeIds).slice(0, redoCount))}
          >
            Redo {redoCount} {redoCount === 1 ? 'mistake' : 'mistakes'}
          </button>
        </section>
      )}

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
          hint={`${formatDuration(amount * MS_PER_QUESTION)} for ${amount} ${amount === 1 ? 'question' : 'questions'}, explained at the end`}
          checked={mode === 'timed'}
          onChange={() => setMode('timed')}
        />
      </fieldset>

      <fieldset>
        <legend>Topic</legend>
        <Choice
          name="topic"
          label="All topics"
          count={bank.length}
          checked={topic === null}
          onChange={() => setTopic(null)}
        />
        {topics.map(({ key, module, topic: name, count }) => (
          <Choice
            key={key}
            name="topic"
            label={manyModules ? `${module}: ${name}` : name}
            count={count}
            checked={topic === key}
            onChange={() => setTopic(key)}
          />
        ))}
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

      <div className="action-bar">
        {waiting ? (
          <div className="stack" role="group" aria-label="End your unfinished quiz?">
            <p className="note" role="alert">
              This will end your unfinished quiz.
            </p>
            <button className="primary" onClick={() => onStart(waiting.mode, waiting.ids)}>
              End it and start new
            </button>
            {/* Focus brings this into view if the page is scrolled elsewhere. */}
            <button className="secondary" autoFocus onClick={() => setWaiting(null)}>
              Keep it
            </button>
          </div>
        ) : (
          <>
            <p className="note" role="status">
              {available < size &&
                `Only ${available} ${available === 1 ? 'question is' : 'questions are'} available for this choice.`}
            </p>
            <button
              className={unfinished ? 'secondary' : 'primary'}
              disabled={available === 0}
              onClick={() => begin(mode, pickQuestionIds(bank, topic, amount))}
            >
              {available < size
                ? `Start with ${amount} ${amount === 1 ? 'question' : 'questions'}`
                : 'Start'}
            </button>
          </>
        )}
      </div>

      <HomeExtras stats={stats} />
    </>
  )
}

interface ChoiceProps {
  name: string
  label: string
  hint?: string
  count?: number
  checked: boolean
  onChange: () => void
}

function Choice({ name, label, hint, count, checked, onChange }: ChoiceProps) {
  return (
    <label className="choice">
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      <span className="choice-text">
        {label}
        {hint && <span className="hint">{hint}</span>}
      </span>
      {count !== undefined && (
        <span className="muted">
          {count}
          <span className="visually-hidden"> available</span>
        </span>
      )}
    </label>
  )
}
