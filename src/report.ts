/** A link that opens the user's email app with the question ID already filled in. */
export function reportLink(email: string, questionId: string): string {
  const subject = `Problem with question ${questionId}`
  const body = `Question ID: ${questionId}\r\n\r\nWhat is the problem?\r\n`
  return mailLink(email, subject, body)
}

export function feedbackLink(email: string): string {
  return mailLink(email, 'Feedback on the app', 'What works, and what would you change?\r\n')
}

function mailLink(email: string, subject: string, body: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
