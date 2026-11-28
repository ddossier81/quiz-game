// HTTP communication with the quiz server.

/**
 * @typedef {object} Question
 * @property {number} id - Question number.
 * @property {string} question - Question text.
 * @property {Record<string, string>} [alternatives] - Choices keyed by the value to send back.
 * @property {number} [limit] - Seconds allowed for this question.
 * @property {string} nextURL - Absolute URL to post the answer to.
 */

/**
 * @typedef {object} AnswerResult
 * @property {boolean} correct - Whether the server accepted the answer.
 * @property {string|null} nextURL - Absolute URL of the next question, or null when the quiz is over.
 */

/**
 * Fetches a question.
 *
 * @param {string} url - URL of the question.
 * @returns {Promise<Question>} the question, with its nextURL made absolute
 */
export async function fetchQuestion (url) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Could not load question (HTTP ${response.status})`)
  }

  const question = await response.json()
  return { ...question, nextURL: resolveUrl(question.nextURL, response.url) }
}

/**
 * Sends an answer to the quiz server.
 *
 * @param {string} url - URL to post the answer to.
 * @param {string} answer - Free-text answer or the key of the chosen alternative.
 * @returns {Promise<AnswerResult>} whether the answer was right and where to go next
 */
export async function postAnswer (url, answer) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answer })
  })

  // The server rejects wrong answers with 400; anything else is a real failure.
  if (response.status === 400) {
    return { correct: false, nextURL: null }
  }
  if (!response.ok) {
    throw new Error(`Could not submit answer (HTTP ${response.status})`)
  }

  const { nextURL } = await response.json()
  return { correct: true, nextURL: nextURL ? resolveUrl(nextURL, response.url) : null }
}

/**
 * Servers may link with relative URLs; resolve them against the response they came from.
 *
 * @param {string} url - URL from a response body.
 * @param {string} base - URL of that response.
 * @returns {string} absolute URL
 */
function resolveUrl (url, base) {
  return new URL(url, base).href
}
