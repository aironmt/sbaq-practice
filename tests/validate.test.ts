import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { validateFiles } from '../src/questions/validate.ts'

const root = join(import.meta.dirname, '..')

function makeQuestion(changes: Record<string, unknown> = {}) {
  const option = (letter: string) => ({ text: `Option ${letter}`, explanation: `Why ${letter}` })
  return {
    id: 'test-001',
    module: 'Test module',
    topic: 'Test topic',
    scenario: 'A scenario.',
    question: 'A question?',
    options: { A: option('A'), B: option('B'), C: option('C'), D: option('D'), E: option('E') },
    correctOption: 'A',
    closestWrongOption: 'B',
    decidingFactor: 'A word.',
    rule: 'A rule.',
    source: 'SOURCE NEEDED',
    status: 'draft',
    checkedBy: null,
    lastChecked: null,
    ...changes,
  }
}

function errorsFor(...questions: unknown[]) {
  return validateFiles([{ name: 'test.json', text: JSON.stringify(questions) }]).errors
}

describe('question validation', () => {
  it('accepts a complete draft question', () => {
    expect(errorsFor(makeQuestion())).toEqual([])
  })

  it('accepts every question in the questions folder', () => {
    const folder = join(root, 'questions')
    const files = readdirSync(folder)
      .filter((name) => name.endsWith('.json'))
      .map((name) => ({ name, text: readFileSync(join(folder, name), 'utf8') }))
    expect(validateFiles(files).errors).toEqual([])
  })

  it('reports each blank in the unfilled template', () => {
    const text = readFileSync(join(root, 'docs', 'question-template.json'), 'utf8')
    const { errors } = validateFiles([{ name: 'template', text: `[${text}]` }])
    expect(errors.join('\n')).toContain('"scenario" is missing or empty')
    expect(errors.join('\n')).not.toContain('unknown field')
  })

  it.each([
    ['id', 'Contract 1', 'lowercase letters'],
    ['scenario', '  ', '"scenario" is missing or empty'],
    ['source', undefined, '"source" is missing or empty'],
    ['topic', 'Terms ', 'space at the start or end'],
    ['correctOption', 'F', '"correctOption" must be one of A, B, C, D, E'],
    ['closestWrongOption', 'A', 'must be different'],
    ['status', 'done', '"status" must be "draft" or "checked"'],
    ['lastChecked', '2027-02-30', 'must be a real date'],
    ['soruce', 'typo', 'unknown field "soruce"'],
  ])('explains a problem with %s', (field, value, message) => {
    const errors = errorsFor(makeQuestion({ [field]: value }))
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('test.json')
    expect(errors[0]).toContain(message)
  })

  it('explains missing, empty, repeated and extra options', () => {
    const { options } = makeQuestion()
    const errors = errorsFor(
      makeQuestion({
        options: {
          A: options.A,
          B: { ...options.B, text: 'option a' },
          C: { ...options.C, explanation: '' },
          D: options.D,
          F: options.E,
        },
      }),
    ).join('\n')
    expect(errors).toContain('options A and B have the same text')
    expect(errors).toContain('option C has no explanation')
    expect(errors).toContain('option E is missing')
    expect(errors).toContain('"F" is not a valid option letter')
  })

  it('needs a name, date and real source before a question can be "checked"', () => {
    expect(errorsFor(makeQuestion({ status: 'checked' }))).toHaveLength(3)
    const complete = {
      status: 'checked',
      checkedBy: 'A Tutor',
      lastChecked: '2027-01-31',
      source: 'A source',
    }
    expect(errorsFor(makeQuestion(complete))).toEqual([])
  })

  it('finds the same id in two files', () => {
    const text = JSON.stringify([makeQuestion()])
    const { errors } = validateFiles([
      { name: 'one.json', text },
      { name: 'two.json', text },
    ])
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('already used by question 1 in one.json')
  })

  it.each([
    ['broken JSON', '[{"id": "x",}]', 'not valid JSON'],
    ['a file that is not a list', '{}', 'must be a list'],
    ['an empty list', '[]', 'no questions'],
  ])('explains %s', (_name, text, message) => {
    expect(validateFiles([{ name: 'bad.json', text }]).errors[0]).toContain(message)
  })

  it('explains an empty questions folder', () => {
    expect(validateFiles([]).errors[0]).toContain('No question files')
  })
})
