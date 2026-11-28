/**
 * @typedef {object} Question
 * @property {string} question - Text shown to the player.
 * @property {Record<string, string>} [alternatives] - Choices keyed by the value to send back.
 *   Questions without alternatives expect a free-text answer.
 * @property {string} answer - Correct alternative key or free-text answer (case-insensitive).
 * @property {number} [limit] - Seconds the player gets, when it differs from the default.
 */

/** @type {Question[]} */
export const questions = [
  {
    question: 'Which HTTP method is idempotent and used to replace a resource?',
    alternatives: { alt1: 'POST', alt2: 'PUT', alt3: 'PATCH', alt4: 'CONNECT' },
    answer: 'alt2'
  },
  {
    question: 'What does typeof null return in JavaScript?',
    answer: 'object'
  },
  {
    question: 'Which status code means "Too Many Requests"?',
    alternatives: { alt1: '409', alt2: '418', alt3: '429', alt4: '503' },
    answer: 'alt3'
  },
  {
    question: 'What is 0.1 + 0.2 === 0.3 in JavaScript: true or false?',
    answer: 'false',
    limit: 8
  },
  {
    question: 'Which CSS property turns an element into a flex container?',
    answer: 'display'
  },
  {
    question: 'Which array method returns a new array without changing the original?',
    alternatives: { alt1: 'push', alt2: 'splice', alt3: 'sort', alt4: 'map' },
    answer: 'alt4'
  },
  {
    question: 'How many bits are in one byte?',
    answer: '8',
    limit: 5
  }
]
