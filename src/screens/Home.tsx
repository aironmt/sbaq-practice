import { config } from '../config.ts'
import { setupLink } from '../pages.ts'
import type { Question } from '../questions/types.ts'
import { getModules, pickQuestionIds, shuffle } from '../quiz/pick.ts'
import type { Session, SessionMode } from '../quiz/session.ts'
import { formatClock } from '../quiz/time.ts'
import { daysUntil, describeCountdown } from '../settings.ts'
import { HomeExtras } from './HomeExtras.tsx'

const QUICK_SIZE = 5
const MOST_MISTAKES_AT_ONCE = 20

interface Props {
  bank: Question[]
  unfinished: Session | null
  mistakeIds: string[]
  examDate: string | null
  onStart: (mode: SessionMode, ids: string[]) => void
  onResume: () => void
}

export function Home({ bank, unfinished, mistakeIds, examDate, onStart, onResume }: Props) {
  const modules = getModules(bank)
  const redoCount = Math.min(mistakeIds.length, MOST_MISTAKES_AT_ONCE)

  return (
    <>
      <header className="top-bar home-bar">
        <h1 tabIndex={-1}>{config.appName}</h1>
        <a className="menu-link" href="#menu">
          <span aria-hidden="true">☰</span> Menu
        </a>
      </header>

      <p className="card countdown">
        {examDate ? (
          <strong>{describeCountdown(daysUntil(examDate))}</strong>
        ) : (
          <span>Counting down to an exam?</span>
        )}
        <a href="#settings">{examDate ? 'Change date' : 'Set the date'}</a>
      </p>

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

      <nav aria-labelledby="subjects-heading">
        <h2 id="subjects-heading">Choose a subject</h2>
        <ul className="links">
          {modules.length > 1 && (
            <SubjectLink module={null} name="All subjects, mixed" detail={`${bank.length} questions`} />
          )}
          {modules.map(({ module, count, topics }) => (
            <SubjectLink
              key={module}
              module={module}
              name={module}
              detail={`${count} ${count === 1 ? 'question' : 'questions'} on ${topics} ${topics === 1 ? 'topic' : 'topics'}`}
            />
          ))}
        </ul>
      </nav>

      {mistakeIds.length > 0 && (
        <section className="card" aria-labelledby="mistakes-heading">
          <h2 id="mistakes-heading">Mistakes ({mistakeIds.length})</h2>
          <p>Get a question right twice in a row to clear it.</p>
          <button
            className="secondary"
            onClick={() => onStart('practice', shuffle(mistakeIds).slice(0, redoCount))}
          >
            Redo {redoCount} {redoCount === 1 ? 'mistake' : 'mistakes'}
          </button>
        </section>
      )}

      <div className="action-bar">
        <button
          className={unfinished ? 'secondary' : 'primary'}
          onClick={() => onStart('practice', pickQuestionIds(bank, null, QUICK_SIZE))}
        >
          Quick {Math.min(QUICK_SIZE, bank.length)}: start now
        </button>
      </div>

      <HomeExtras />
    </>
  )
}

function SubjectLink(props: { module: string | null; name: string; detail: string }) {
  return (
    <li>
      <a href={setupLink(props.module)}>
        <span>
          <strong>{props.name}</strong>
          <span className="hint">{props.detail}</span>
        </span>
        <span aria-hidden="true">›</span>
      </a>
    </li>
  )
}
