import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import { createQuizApi } from '../server/quiz-api.js'

const questions = [
  { question: 'First?', answer: 'Yes' },
  { question: 'Pick b', alternatives: { a: 'A', b: 'B' }, answer: 'b', limit: 5 }
]

let server
let origin

before(async () => {
  server = createServer(createQuizApi({ basePath: '/api', questions }))
  await new Promise(resolve => server.listen(0, resolve))
  origin = `http://localhost:${server.address().port}`
})

after(() => server.close())

const postAnswer = (id, body) => fetch(`${origin}/api/answer/${id}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: typeof body === 'string' ? body : JSON.stringify(body)
})

test('serves a free-text question with a default time limit', async () => {
  const response = await fetch(`${origin}/api/question/1`)
  const body = await response.json()

  assert.equal(response.status, 200)
  assert.equal(body.question, 'First?')
  assert.equal(body.limit, 10)
  assert.equal(body.nextURL, '/api/answer/1')
  assert.equal(body.alternatives, undefined)
  assert.equal(body.answer, undefined, 'the correct answer must never be sent to the client')
})

test('serves alternatives and a custom time limit', async () => {
  const body = await (await fetch(`${origin}/api/question/2`)).json()

  assert.deepEqual(body.alternatives, { a: 'A', b: 'B' })
  assert.equal(body.limit, 5)
})

test('accepts a correct answer regardless of case and links to the next question', async () => {
  const response = await postAnswer(1, { answer: '  yes ' })

  assert.equal(response.status, 200)
  assert.equal((await response.json()).nextURL, '/api/question/2')
})

test('omits nextURL after the last question', async () => {
  const response = await postAnswer(2, { answer: 'b' })

  assert.equal(response.status, 200)
  assert.equal((await response.json()).nextURL, undefined)
})

test('rejects wrong answers and malformed bodies with 400', async () => {
  assert.equal((await postAnswer(1, { answer: 'no' })).status, 400)
  assert.equal((await postAnswer(1, {})).status, 400)
  assert.equal((await postAnswer(1, 'not json')).status, 400)
})

test('responds with 404 for unknown questions and 405 for wrong methods', async () => {
  assert.equal((await fetch(`${origin}/api/question/99`)).status, 404)
  assert.equal((await fetch(`${origin}/api/answer/1`)).status, 405)
  assert.equal((await fetch(`${origin}/other`)).status, 404)
})
