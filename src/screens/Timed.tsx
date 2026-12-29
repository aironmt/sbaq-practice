// The question screen for a timed quiz. Nothing is marked or explained until the end.
import { useEffect, useRef, useState } from 'react'
import { questionsById } from '../questions/index.ts'
import type { OptionLetter } from '../questions/types.ts'
import { currentId, type Session } from '../quiz/session.ts'
import { formatClock } from '../quiz/time.ts'
import { OptionChoices, QuestionIntro, ReportProblem } from './parts.tsx'

const LAST_MINUTE = 60_000

interface Props {
  session: Session
  onSelect: (letter: OptionLetter) => void
  onMove: (position: number) => void
  onFinish: () => void
  onPause: () => void
}

export function Timed({ session, onSelect, onMove, onFinish, onPause }: Props) {
  const [showingAll, setShowingAll] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const id = currentId(session)
  const question = questionsById.get(id)!
  const { position, questionIds, answers } = session
  const remaining = session.remainingMs ?? 0
  const isLast = position === questionIds.length - 1

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [id, showingAll])

  function open(index: number) {
    onMove(index)
    setShowingAll(false)
  }

  return (
    <>
      <header className="top-bar timer-bar">
        <span className="timer" role="timer">
          {formatClock(remaining)} left
        </span>
        <button className="link" onClick={onPause}>
          Pause
        </button>
      </header>
      <p className="visually-hidden" role="status">
        {remaining <= LAST_MINUTE && 'Less than one minute left'}
      </p>

      {showingAll ? (
        <>
          <h1 ref={heading} tabIndex={-1}>
            All questions
          </h1>
          <p>
            You've answered {Object.keys(answers).length} of {questionIds.length}. Tap a question to
            go back to it. Blanks count as wrong.
          </p>
          <ul className="question-grid">
            {questionIds.map((questionId, index) => {
              const answer = answers[questionId]
              return (
                <li key={questionId}>
                  <button
                    className={answer ? '' : 'blank'}
                    aria-label={`Question ${index + 1}, ${answer ? `answered ${answer}` : 'not answered'}`}
                    onClick={() => open(index)}
                  >
                    {index + 1}: {answer ?? '–'}
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="action-bar stack">
            <button className="primary" onClick={onFinish}>
              Finish and see results
            </button>
            <button className="secondary" onClick={() => setShowingAll(false)}>
              Keep going
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="top-bar">
            <h1 ref={heading} tabIndex={-1}>
              Question {position + 1} of {questionIds.length}
            </h1>
            <button className="link" onClick={() => setShowingAll(true)}>
              All questions
            </button>
          </div>
          <QuestionIntro question={question} label="Timed" />
          <OptionChoices question={question} selected={answers[id]} onSelect={onSelect} />
          <ReportProblem id={id} />
          <div className="action-bar pair">
            <button
              className="secondary"
              disabled={position === 0}
              onClick={() => onMove(position - 1)}
            >
              Back
            </button>
            <button
              className="primary"
              onClick={() => (isLast ? setShowingAll(true) : onMove(position + 1))}
            >
              {isLast ? 'Review and finish' : 'Next'}
            </button>
          </div>
        </>
      )}
    </>
  )
}
