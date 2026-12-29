import type { Question } from '../src/questions/types.ts'

/** A valid question whose right answer is A. */
export function fakeQuestion(id: string, topic = 'Topic one', module = 'Module one'): Question {
  const option = (letter: string) => ({ text: `Option ${letter}`, explanation: `Why ${letter}` })
  return {
    id,
    module,
    topic,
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
  }
}
