// The question screen for Practice and Final Two, which explain each answer straight away.
import { useEffect, useRef } from 'react'
import { questionsById } from '../questions/index.ts'
import { OPTION_LETTERS, type OptionLetter } from '../questions/types.ts'
import type { Mistakes } from '../quiz/mistakes.ts'
import { currentId, type Session } from '../quiz/session.ts'
import { Explanation, OptionChoices, QuestionIntro, ReportProblem } from './parts.tsx'

interface Props {
  session: Session
  mistakes: Mistakes
  onSelect: (letter: OptionLetter) => void
  onCheck: () => void
  onNext: () => void
  onHome: () => void
}

export function Practice({ session, mistakes, onSelect, onCheck, onNext, onHome }: Props) {
  const id = currentId(session)
  const question = questionsById.get(id)!
  const answer = session.answers[id]
  const isFinalTwo = session.mode === 'finalTwo'
  const letters = isFinalTwo
    ? OPTION_LETTERS.filter(
        (letter) => letter === question.correctOption || letter === question.closestWrongOption,
      )
    : OPTION_LETTERS
  const canCheck = letters.some((letter) => letter === session.selected)
  const isLast = session.position === session.questionIds.length - 1
  const questionHeading = useRef<HTMLHeadingElement>(null)
  const verdictHeading = useRef<HTMLHeadingElement>(null)
  const checked = answer !== undefined

  // Move to the new question, or to the result once it is checked. Screen readers follow too.
  useEffect(() => {
    const heading = checked ? verdictHeading.current : questionHeading.current
    heading?.focus({ preventScroll: true })
    if (checked) heading?.scrollIntoView({ block: 'start' })
    else window.scrollTo(0, 0)
  }, [id, checked])

  return (
    <>
      <header className="top-bar">
        <h1 ref={questionHeading} tabIndex={-1}>
          Question {session.position + 1} of {session.questionIds.length}
        </h1>
        <button className="link" onClick={onHome}>
          Home
        </button>
      </header>

      <QuestionIntro question={question} label={isFinalTwo ? 'Final Two' : 'Practice'} />

      {answer === undefined ? (
        <OptionChoices
          question={question}
          letters={letters}
          selected={session.selected}
          onSelect={onSelect}
        />
      ) : (
        <>
          <h2>{question.question}</h2>
          <h2 ref={verdictHeading} tabIndex={-1} className="verdict">
            {answer === question.correctOption
              ? '✓ Correct'
              : `✗ Not quite. The answer is ${question.correctOption}.`}
          </h2>
          <MistakeNote streak={mistakes[id]} isFinalTwo={isFinalTwo} />
          {isFinalTwo && (
            <section className="card deciding">
              <h3>What decides it</h3>
              <p>{question.decidingFactor}</p>
            </section>
          )}
          <Explanation question={question} letters={letters} answer={answer} />
        </>
      )}

      <ReportProblem id={id} />

      <div className="action-bar">
        {answer === undefined ? (
          <button className="primary" disabled={!canCheck} onClick={onCheck}>
            {canCheck ? 'Check answer' : 'Choose an answer'}
          </button>
        ) : (
          <button className="primary" onClick={onNext}>
            {isLast ? 'See results' : 'Next question'}
          </button>
        )}
      </div>
    </>
  )
}

/** Says where this question stands in Mistakes. A missing streak means it isn't there. */
function MistakeNote({ streak, isFinalTwo }: { streak: number | undefined; isFinalTwo: boolean }) {
  if (streak === undefined) return null
  let text = 'This question is in Mistakes.'
  if (isFinalTwo) text += ' To clear it, get it right in Practice or by redoing your mistakes.'
  else if (streak > 0) text += ' Get it right again next time to clear it.'
  return <p className="muted">{text}</p>
}
