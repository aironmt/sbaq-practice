// Loads every .json file in the "questions" folder, so new files appear automatically.
// The build runs the validation script first, so broken questions never go online.
import type { Question } from './types.ts'

const files = import.meta.glob<Question[]>('../../questions/*.json', {
  eager: true,
  import: 'default',
})

export const questions: Question[] = Object.values(files).flat()
export const questionsById = new Map(questions.map((question) => [question.id, question]))
