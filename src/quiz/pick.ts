// Lists the topics and picks questions for a quiz.
import type { Question } from '../questions/types.ts'

export interface Topic {
  key: string
  module: string
  topic: string
  count: number
}

/** Two modules can share a topic name, so the key includes both. */
export function topicKey({ module, topic }: Pick<Question, 'module' | 'topic'>): string {
  return JSON.stringify([module, topic])
}

export function getTopics(bank: Question[]): Topic[] {
  const topics = new Map<string, Topic>()
  for (const question of bank) {
    const key = topicKey(question)
    const existing = topics.get(key)
    if (existing) existing.count += 1
    else topics.set(key, { key, module: question.module, topic: question.topic, count: 1 })
  }
  return [...topics.values()]
}

export interface Module {
  module: string
  count: number
  topics: number
}

export function getModules(bank: Question[]): Module[] {
  const modules = new Map<string, Module>()
  for (const { module, count } of getTopics(bank)) {
    const existing = modules.get(module) ?? { module, count: 0, topics: 0 }
    modules.set(module, existing)
    existing.count += count
    existing.topics += 1
  }
  return [...modules.values()]
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let last = result.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1))
    ;[result[last], result[other]] = [result[other]!, result[last]!]
  }
  return result
}

/** Picks up to `count` different questions. A null topic means every topic. */
export function pickQuestionIds(
  bank: Question[],
  topic: string | null,
  count: number,
  random?: () => number,
): string[] {
  const matching = bank.filter((question) => topic === null || topicKey(question) === topic)
  const uniqueIds = [...new Set(matching.map((question) => question.id))]
  return shuffle(uniqueIds, random).slice(0, count)
}
