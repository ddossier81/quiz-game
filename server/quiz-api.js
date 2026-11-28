import { questions as defaultQuestions } from './questions.js'

const DEFAULT_TIME_LIMIT = 10
const MAX_BODY_BYTES = 10_000

/**
 * Creates the quiz API as a Connect-style middleware.
 *
 * The API is hypermedia driven: the client only needs the URL of the first
 * question. Every response tells it where to go next.
 *
 *   GET  {base}/question/:id  -> { id, question, alternatives?, limit, nextURL }
 *   POST {base}/answer/:id    -> 200 { message, nextURL? }  (no nextURL = quiz finished)
 *                                400 { message }            (wrong answer)
 *
 * @param {object} [options] - Options.
 * @param {string} [options.basePath] - Path prefix the API is mounted under.
 * @param {import('./questions.js').Question[]} [options.questions] - Questions to serve.
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next?: Function) => void} middleware
 */
export function createQuizApi ({ basePath = '', questions = defaultQuestions } = {}) {
  const route = new RegExp(`^${basePath}/(question|answer)/(\\d+)$`)

  return async function quizApi (req, res, next) {
    const { pathname } = new URL(req.url, 'http://localhost')
    const match = route.exec(pathname)

    if (!match) {
      return next ? next() : sendJson(res, 404, { message: 'Not found' })
    }

    const [, resource, idText] = match
    const id = Number(idText)
    const question = questions[id - 1]

    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

    if (req.method === 'OPTIONS') {
      res.writeHead(204).end()
    } else if (!question) {
      sendJson(res, 404, { message: `There is no question ${id}` })
    } else if (resource === 'question' && req.method === 'GET') {
      sendJson(res, 200, {
        id,
        question: question.question,
        ...(question.alternatives && { alternatives: question.alternatives }),
        limit: question.limit ?? DEFAULT_TIME_LIMIT,
        nextURL: `${basePath}/answer/${id}`,
        message: 'Send your answer as JSON ({ "answer": ... }) with HTTP POST to nextURL'
      })
    } else if (resource === 'answer' && req.method === 'POST') {
      await handleAnswer(req, res, { id, question, isLast: id === questions.length, basePath })
    } else {
      sendJson(res, 405, { message: 'Method not allowed' })
    }
  }
}

/**
 * Checks a posted answer and points the client to the next question.
 *
 * @param {import('node:http').IncomingMessage} req - Request.
 * @param {import('node:http').ServerResponse} res - Response.
 * @param {object} context - Question being answered.
 * @param {number} context.id - Question number.
 * @param {import('./questions.js').Question} context.question - Question.
 * @param {boolean} context.isLast - Whether this is the final question.
 * @param {string} context.basePath - Path prefix of the API.
 */
async function handleAnswer (req, res, { id, question, isLast, basePath }) {
  let answer

  try {
    answer = JSON.parse(await readBody(req)).answer
  } catch {
    return sendJson(res, 400, { message: 'The request body must be JSON: { "answer": ... }' })
  }

  if (String(answer ?? '').trim().toLowerCase() !== question.answer.toLowerCase()) {
    return sendJson(res, 400, { message: 'Wrong answer' })
  }

  sendJson(res, 200, isLast
    ? { message: 'Correct! That was the last question.' }
    : { message: 'Correct!', nextURL: `${basePath}/question/${id + 1}` })
}

/**
 * Reads a request body, rejecting bodies that are unreasonably large.
 *
 * @param {import('node:http').IncomingMessage} req - Request.
 * @returns {Promise<string>} body text
 */
async function readBody (req) {
  let body = ''

  for await (const chunk of req) {
    body += chunk
    if (body.length > MAX_BODY_BYTES) {
      throw new Error('Request body too large')
    }
  }
  return body
}

/**
 * @param {import('node:http').ServerResponse} res - Response.
 * @param {number} status - HTTP status code.
 * @param {object} payload - Body to serialize.
 */
function sendJson (res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(payload))
}
