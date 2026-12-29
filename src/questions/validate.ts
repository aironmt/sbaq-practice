// Checks question files and explains any problem in plain English.
// Used by scripts/validate-questions.ts and by the tests.
import { OPTION_LETTERS, type Question } from './types.ts'

export interface QuestionFile {
  name: string
  text: string
}

export interface ValidationResult {
  questions: Question[]
  errors: string[]
}

type JsonObject = Record<string, unknown>

const TEXT_FIELDS = [
  'module',
  'topic',
  'scenario',
  'question',
  'decidingFactor',
  'rule',
  'source',
]

const ALL_FIELDS = [
  'id',
  ...TEXT_FIELDS,
  'options',
  'correctOption',
  'closestWrongOption',
  'status',
  'checkedBy',
  'lastChecked',
]

const LETTER_LIST = OPTION_LETTERS.join(', ')

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function isLetter(value: unknown): boolean {
  return OPTION_LETTERS.some((letter) => letter === value)
}

function isRealDate(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

function checkOptions(options: unknown): string[] {
  if (!isObject(options)) {
    return [`"options" must contain five options: ${LETTER_LIST}`]
  }
  const problems: string[] = []
  const seen = new Map<string, string>()

  for (const letter of OPTION_LETTERS) {
    const option = options[letter]
    if (!isObject(option)) {
      problems.push(`option ${letter} is missing`)
      continue
    }
    if (!hasText(option.text)) {
      problems.push(`option ${letter} has no text`)
    } else {
      const key = option.text.trim().toLowerCase()
      const earlier = seen.get(key)
      if (earlier) problems.push(`options ${earlier} and ${letter} have the same text`)
      else seen.set(key, letter)
    }
    if (!hasText(option.explanation)) {
      problems.push(`option ${letter} has no explanation`)
    }
    for (const field of Object.keys(option)) {
      if (field !== 'text' && field !== 'explanation') {
        problems.push(`option ${letter} has an unknown field "${field}" (check the spelling)`)
      }
    }
  }
  for (const letter of Object.keys(options)) {
    if (!isLetter(letter)) {
      problems.push(`"${letter}" is not a valid option letter (use ${LETTER_LIST})`)
    }
  }
  return problems
}

function checkStatus(question: JsonObject): string[] {
  const { status, checkedBy, lastChecked, source } = question
  const problems: string[] = []

  if (status === 'draft') {
    if (checkedBy !== null && typeof checkedBy !== 'string') {
      problems.push('"checkedBy" must be a name in quotes, or null if nobody has checked it')
    }
    if (lastChecked !== null && !isRealDate(lastChecked)) {
      problems.push('"lastChecked" must be a real date like "2027-01-31", or null')
    }
  } else if (status === 'checked') {
    if (!hasText(checkedBy)) {
      problems.push('it is marked "checked", so "checkedBy" must name the person who checked it')
    }
    if (!isRealDate(lastChecked)) {
      problems.push('it is marked "checked", so "lastChecked" must be a real date like "2027-01-31"')
    }
    if (typeof source === 'string' && source.toUpperCase().includes('SOURCE NEEDED')) {
      problems.push('it is marked "checked" but its source still says "SOURCE NEEDED"')
    }
  } else {
    problems.push('"status" must be "draft" or "checked"')
  }
  return problems
}

function checkQuestion(question: JsonObject): string[] {
  const problems: string[] = []

  if (!hasText(question.id)) {
    problems.push('"id" is missing or empty')
  } else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(question.id)) {
    problems.push('"id" can only use lowercase letters, numbers and hyphens, like "contract-011"')
  }
  for (const field of TEXT_FIELDS) {
    const value = question[field]
    if (!hasText(value)) {
      problems.push(`"${field}" is missing or empty`)
    } else if ((field === 'module' || field === 'topic') && value !== value.trim()) {
      problems.push(`"${field}" has a space at the start or end`)
    }
  }

  problems.push(...checkOptions(question.options))

  for (const field of ['correctOption', 'closestWrongOption']) {
    if (!isLetter(question[field])) {
      problems.push(`"${field}" must be one of ${LETTER_LIST}`)
    }
  }
  if (isLetter(question.correctOption) && question.correctOption === question.closestWrongOption) {
    problems.push('"correctOption" and "closestWrongOption" must be different')
  }

  problems.push(...checkStatus(question))

  for (const field of Object.keys(question)) {
    if (!ALL_FIELDS.includes(field)) {
      problems.push(`unknown field "${field}" (check the spelling)`)
    }
  }
  return problems
}

export function validateFiles(files: QuestionFile[]): ValidationResult {
  const questions: Question[] = []
  const errors: string[] = []
  const idLocations = new Map<string, string>()

  if (files.length === 0) {
    errors.push('No question files were found in the "questions" folder.')
  }

  for (const file of files) {
    let data: unknown
    try {
      data = JSON.parse(file.text.replace(/^\uFEFF/, ''))
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      errors.push(
        `${file.name}: this file is not valid JSON. ` +
          `Look for a missing or extra comma, quote mark or bracket near this point: ${detail}`,
      )
      continue
    }
    if (!Array.isArray(data)) {
      errors.push(`${file.name}: the file must be a list, starting with [ and ending with ]`)
      continue
    }
    if (data.length === 0) {
      errors.push(`${file.name}: the file has no questions in it`)
    }

    data.forEach((item: unknown, index) => {
      const place = `question ${index + 1} in the file`
      if (!isObject(item)) {
        errors.push(`${file.name}, ${place}: it must start with { and end with }`)
        return
      }
      const label = hasText(item.id) ? `${item.id} (${place})` : place
      const problems = checkQuestion(item)

      if (hasText(item.id)) {
        const earlier = idLocations.get(item.id)
        if (earlier) problems.push(`the id "${item.id}" is already used by ${earlier}`)
        else idLocations.set(item.id, `${place} ${file.name}`.replace('the file ', ''))
      }

      if (problems.length === 0) questions.push(item as unknown as Question)
      for (const problem of problems) errors.push(`${file.name}, ${label}: ${problem}`)
    })
  }

  return { questions, errors }
}
