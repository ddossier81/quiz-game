// Game flow: start, question loop, win and lose conditions.

import { fetchQuestion, postAnswer } from './api.js'
import { getHighScores, saveHighScore } from './highscores.js'
import { Countdown } from './timer.js'
import * as views from './views.js'

const START_URL = import.meta.env.VITE_QUIZ_START_URL || '/api/question/1'
const DEFAULT_TIME_LIMIT = 10

let nickname = ''
let startedAt = 0

// Incremented whenever a round ends, so that responses arriving after a
// timeout or restart can be recognized as stale and ignored.
let round = 0

const countdown = new Countdown(
  views.renderTimer,
  () => endGame('Time is up!')
)

const navigation = {
  onRestart: showStart,
  onShowHighScores: showHighScores
}

/** Shows the start screen. */
export function showStart () {
  stopRound()
  views.renderStart({ onStart: startGame, onShowHighScores: showHighScores }, nickname)
}

/** Shows the saved high scores. */
function showHighScores () {
  stopRound()
  views.renderHighScores(getHighScores(), showStart)
}

/**
 * Starts a new game.
 *
 * @param {string} name - Player nickname.
 */
async function startGame (name) {
  nickname = name
  startedAt = performance.now()
  await askQuestion(START_URL, ++round)
}

/**
 * Loads and shows a question and starts its countdown.
 *
 * @param {string} url - URL of the question.
 * @param {number} currentRound - Round this request belongs to.
 */
async function askQuestion (url, currentRound) {
  try {
    const question = await fetchQuestion(url)
    if (currentRound !== round) return

    views.renderQuestion(question, (answer) => submitAnswer(question, answer, currentRound))
    countdown.start(Number(question.limit) || DEFAULT_TIME_LIMIT)
  } catch (error) {
    if (currentRound === round) endGame(connectionError(error))
  }
}

/**
 * Sends an answer and moves on to the next question, the victory screen or game over.
 *
 * @param {import('./api.js').Question} question - Question being answered.
 * @param {string} answer - Player's answer.
 * @param {number} currentRound - Round this answer belongs to.
 */
async function submitAnswer (question, answer, currentRound) {
  // The clock stops as soon as the player commits, not when the server replies.
  countdown.stop()

  try {
    const result = await postAnswer(question.nextURL, answer)
    if (currentRound !== round) return

    if (!result.correct) {
      endGame('Wrong answer.')
    } else if (result.nextURL) {
      await askQuestion(result.nextURL, currentRound)
    } else {
      win()
    }
  } catch (error) {
    if (currentRound === round) endGame(connectionError(error))
  }
}

/** Records the score and shows the victory screen. */
function win () {
  const totalTime = Math.round((performance.now() - startedAt) / 100) / 10

  stopRound()
  saveHighScore(nickname, totalTime)
  views.renderVictory(nickname, totalTime, navigation)
}

/**
 * Ends the current game without a score.
 *
 * @param {string} reason - Message shown to the player.
 */
function endGame (reason) {
  stopRound()
  views.renderGameOver(reason, navigation)
}

/** Invalidates pending requests and hides the countdown. */
function stopRound () {
  round++
  countdown.stop()
  views.renderTimer(null)
}

/**
 * @param {Error} error - Network or HTTP error.
 * @returns {string} message for the player
 */
function connectionError (error) {
  console.error(error)
  return 'Could not reach the quiz server. Please try again.'
}
