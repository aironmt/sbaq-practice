export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const
export type OptionLetter = (typeof OPTION_LETTERS)[number]

export interface QuestionOption {
  text: string
  explanation: string
}

export interface Question {
  id: string
  module: string
  topic: string
  scenario: string
  question: string
  options: Record<OptionLetter, QuestionOption>
  correctOption: OptionLetter
  closestWrongOption: OptionLetter
  decidingFactor: string
  rule: string
  source: string
  status: 'draft' | 'checked'
  checkedBy: string | null
  lastChecked: string | null
}
