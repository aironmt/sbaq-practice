import { useEffect, useRef } from 'react'
import { questionsById } from '../questions/index.ts'
import { getResults, type Session } from '../quiz/session.ts'
import { Explanation, QuestionIntro, ReportProblem } from './parts.tsx'

interface Props {
  session: Session
  onRetry: (ids: string[]) => void
  onHome: () => void
}

export function Results({ session, onRetry, onHome }: Props) {
  const { correct, total, wrongIds, topics } = getResults(session, questionsById)
  const isTimed = session.mode === 'timed'
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [])

  return (
    <>
      <h1 ref={heading} tabIndex={-1}>
        Your results
      </h1>
      {session.remainingMs === 0 && <p>Time ran out.</p>}
      <p className="score">
        {correct} out of {total}
      </p>
      <p>
        {wrongIds.length === 0
          ? 'You got every question right.'
          : `${wrongIds.length} to go over again, saved in Mistakes.`}
      </p>

      <h2>By topic</h2>
      <ul className="card topic-scores">
        {topics.map((score) => (
          <li key={score.key}>
            <span>{score.topic}</span>
            <strong>
              {score.correct} of {score.total}
            </strong>
          </li>
        ))}
      </ul>

      {/* A timed quiz has explanations to read below, so its buttons don't stay on screen. */}
      <div className={isTimed ? 'stack' : 'action-bar stack'}>
        {wrongIds.length > 0 && (
          <button className="primary" onClick={() => onRetry(wrongIds)}>
            Retry {wrongIds.length} {wrongIds.length === 1 ? 'mistake' : 'mistakes'}
          </button>
        )}
        <button className={wrongIds.length > 0 ? 'secondary' : 'primary'} onClick={onHome}>
          New quiz
        </button>
      </div>

      {isTimed && <Review session={session} />}
    </>
  )
}

/** Explanations for a timed quiz, which are held back until the end. */
function Review({ session }: { session: Session }) {
  return (
    <>
      <h2>Your answers</h2>
      {session.questionIds.map((id, index) => {
        const question = questionsById.get(id)
        if (!question) return null
        const answer = session.answers[id]
        const isRight = answer === question.correctOption
        const outcome = isRight ? '✓ Right' : answer ? '✗ Wrong' : '✗ Not answered'
        return (
          <details key={id} className="card review">
            <summary>
              <span className={isRight ? 'right-text' : 'wrong-text'}>
                {index + 1}. {outcome}
              </span>
              <span className="hint">{question.question}</span>
            </summary>
            <QuestionIntro question={question} label="Timed" />
            <h3>{question.question}</h3>
            <Explanation question={question} answer={answer} />
            <ReportProblem id={id} />
          </details>
        )
      })}
    </>
  )
}
