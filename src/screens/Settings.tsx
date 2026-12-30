// Every change here is saved straight away, so there is no Save button.
import { useRef, useState } from 'react'
import {
  daysUntil,
  describeCountdown,
  isExamDate,
  isExtraTime,
  MAX_EXTRA_TIME,
  type Settings as SettingsValues,
  type TextSize,
  type Theme,
} from '../settings.ts'
import { Choice, PageHeader } from './parts.tsx'

const EXTRA_TIMES = [0, 25, 50]
const TEXT_SIZES: [TextSize, string][] = [
  ['normal', 'Normal'],
  ['large', 'Large'],
  ['largest', 'Largest'],
]
const THEMES: [Theme, string][] = [
  ['system', 'Same as my phone'],
  ['light', 'Light'],
  ['dark', 'Dark'],
]

interface Props {
  settings: SettingsValues
  onChange: (change: Partial<SettingsValues>) => void
}

export function Settings({ settings, onChange }: Props) {
  return (
    <>
      <PageHeader title="Settings" back="Menu" href="#menu" />
      <p className="muted">Changes are saved on this device as you make them.</p>
      <ExamDate date={settings.examDate} onChange={(examDate) => onChange({ examDate })} />
      <ExtraTime value={settings.extraTime} onChange={(extraTime) => onChange({ extraTime })} />

      <fieldset>
        <legend>Text size</legend>
        {TEXT_SIZES.map(([value, label]) => (
          <Choice
            key={value}
            name="text-size"
            label={label}
            checked={settings.textSize === value}
            onChange={() => onChange({ textSize: value })}
          />
        ))}
      </fieldset>

      <fieldset className="last">
        <legend>Colours</legend>
        {THEMES.map(([value, label]) => (
          <Choice
            key={value}
            name="theme"
            label={label}
            checked={settings.theme === value}
            onChange={() => onChange({ theme: value })}
          />
        ))}
      </fieldset>
    </>
  )
}

function ExamDate(props: { date: string | null; onChange: (date: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null)

  function remove() {
    if (input.current) input.current.value = ''
    props.onChange(null)
    input.current?.focus()
  }

  return (
    <div className="field">
      <label htmlFor="exam-date">Exam date</label>
      {/* The browser holds a half-typed date. Only a complete one is saved. */}
      <input
        id="exam-date"
        ref={input}
        type="date"
        defaultValue={props.date ?? ''}
        onChange={({ target }) => {
          if (target.value === '' && !target.validity.badInput) props.onChange(null)
          else if (isExamDate(target.value)) props.onChange(target.value)
        }}
      />
      <p className="hint" role="status">
        {props.date ? `${describeCountdown(daysUntil(props.date))}.` : 'Shows a countdown on Home.'}
      </p>
      {props.date && (
        <button className="secondary" onClick={remove}>
          Remove exam date
        </button>
      )}
    </div>
  )
}

function ExtraTime({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [other, setOther] = useState(!EXTRA_TIMES.includes(value))
  const [typed, setTyped] = useState(value > 0 ? `${value}` : '')
  const typedIsValid = typed !== '' && Number(typed) > 0 && isExtraTime(Number(typed))

  return (
    <fieldset>
      <legend>Extra time</legend>
      <p className="hint">Added to timed quizzes you start from now on.</p>
      {EXTRA_TIMES.map((option) => (
        <Choice
          key={option}
          name="extra-time"
          label={option === 0 ? 'None' : `${option}%`}
          checked={!other && value === option}
          onChange={() => {
            setOther(false)
            onChange(option)
          }}
        />
      ))}
      <Choice
        name="extra-time"
        label="Another amount"
        checked={other}
        onChange={() => {
          setOther(true)
          setTyped(value > 0 ? `${value}` : '')
        }}
      />
      {other && (
        <div className="field">
          <label htmlFor="extra-time-amount">Extra time (%)</label>
          <input
            id="extra-time-amount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={typed}
            aria-describedby="extra-time-help"
            aria-invalid={typed !== '' && !typedIsValid}
            onChange={({ target }) => {
              const text = target.value.trim()
              setTyped(text)
              if (text !== '' && Number(text) > 0 && isExtraTime(Number(text))) onChange(Number(text))
            }}
          />
          <p id="extra-time-help" className="hint" role="status">
            {typedIsValid
              ? `Using ${value}% extra time.`
              : `Enter a whole number from 1 to ${MAX_EXTRA_TIME}. Until then, you have ${value}%.`}
          </p>
        </div>
      )}
    </fieldset>
  )
}
