/** A link that opens the user's email app with the question ID already filled in. */
export function reportLink(email: string, questionId: string): string {
  const subject = `Problem with question ${questionId}`
  const body = `Question ID: ${questionId}\r\n\r\nWhat is the problem?\r\n`
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
