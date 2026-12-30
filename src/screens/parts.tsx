// Pieces shared by the question and results screens.
import { config } from '../config.ts'
import { OPTION_LETTERS, type OptionLetter, type Question } from '../questions/types.ts'
import { reportLink } from '../report.ts'

export function PageHeader(props: { title: string; back: string; href: string }) {
  return (
    <header className="page-header">
      <a href={props.href}>
        <span aria-hidden="true">‹</span> {props.back}
      </a>
      <h1 tabIndex={-1}>{props.title}</h1>
    </header>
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

export function Choice({ name, label, hint, count, checked, onChange }: ChoiceProps) {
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

export function QuestionIntro({ question, label }: { question: Question; label: string }) {
  return (
    <>
      {question.status === 'draft' && <p className="draft">Draft: not legally checked</p>}
      <p className="muted small">
        {label} · {question.topic}
      </p>
      <p className="scenario">{question.scenario}</p>
    </>
  )
}

export function ReportProblem({ id }: { id: string }) {
  return (
    <p className="report small">
      <a href={reportLink(config.reportEmail, id)}>Report a problem</a>
      <span className="muted">Question ID: {id}</span>
    </p>
  )
}

interface OptionChoicesProps {
  question: Question
  letters?: readonly OptionLetter[]
  selected: OptionLetter | null | undefined
  onSelect: (letter: OptionLetter) => void
}

export function OptionChoices({
  question,
  letters = OPTION_LETTERS,
  selected,
  onSelect,
}: OptionChoicesProps) {
  return (
    <fieldset>
      <legend>{question.question}</legend>
      {letters.map((letter) => (
        <label className="choice" key={letter}>
          <input
            type="radio"
            name={`answer-${question.id}`}
            checked={selected === letter}
            onChange={() => onSelect(letter)}
          />
          <span className="choice-text">
            <strong>{letter}.</strong> {question.options[letter].text}
          </span>
        </label>
      ))}
    </fieldset>
  )
}

interface ExplanationProps {
  question: Question
  letters?: readonly OptionLetter[]
  /** Undefined if the question was left blank. */
  answer: OptionLetter | undefined
}

export function Explanation({ question, letters = OPTION_LETTERS, answer }: ExplanationProps) {
  return (
    <>
      <ul className="explained">
        {letters.map((letter) => {
          const isRight = letter === question.correctOption
          const isChosen = letter === answer
          const kind = isRight ? 'right' : isChosen ? 'wrong' : ''
          return (
            <li key={letter} className={`card ${kind}`}>
              {(isRight || isChosen) && (
                <p className="tag">
                  {isRight ? '✓ Right answer' : '✗ Wrong answer'}
                  {isChosen && ' (your choice)'}
                </p>
              )}
              <p>
                <strong>{letter}.</strong> {question.options[letter].text}
              </p>
              <p className="muted">{question.options[letter].explanation}</p>
            </li>
          )
        })}
      </ul>
      <section className="card">
        <h3>The rule</h3>
        <p>{question.rule}</p>
        <h3>Source</h3>
        <p>{question.source}</p>
      </section>
    </>
  )
}
