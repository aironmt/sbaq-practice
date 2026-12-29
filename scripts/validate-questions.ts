// Run with: npm run validate
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { validateFiles } from '../src/questions/validate.ts'

const folder = resolve(process.argv[2] ?? join(import.meta.dirname, '..', 'questions'))
const files = readdirSync(folder)
  .filter((name) => name.endsWith('.json'))
  .map((name) => ({ name, text: readFileSync(join(folder, name), 'utf8') }))

const { questions, errors } = validateFiles(files)

if (errors.length > 0) {
  console.error(`\nFound ${errors.length} problem${errors.length === 1 ? '' : 's'}:\n`)
  for (const error of errors) console.error(`  - ${error}`)
  console.error('\nFix these, save the file and run this again.\n')
  process.exitCode = 1
} else {
  const drafts = questions.filter((question) => question.status === 'draft').length
  const topics = new Map<string, number>()
  for (const { module, topic } of questions) {
    const name = `${module} > ${topic}`
    topics.set(name, (topics.get(name) ?? 0) + 1)
  }
  console.log(`\nAll ${questions.length} questions are valid (${drafts} draft).\n`)
  for (const [name, count] of topics) console.log(`  ${name}: ${count}`)
  console.log('\nIf a topic appears twice, check that its name is spelled the same way each time.\n')
}
