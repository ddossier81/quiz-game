// High score persistence in Web Storage.

const STORAGE_KEY = 'quiz-highscores'
const MAX_SCORES = 5

/**
 * @typedef {object} Score
 * @property {string} name - Player nickname.
 * @property {number} time - Total time in seconds.
 */

/**
 * Reads the saved high scores, fastest first.
 *
 * @returns {Score[]} saved scores; empty if nothing usable is stored
 */
export function getHighScores () {
  try {
    const scores = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []

    return scores
      .filter(score => typeof score?.name === 'string' && Number.isFinite(score?.time))
      .sort((a, b) => a.time - b.time)
      .slice(0, MAX_SCORES)
  } catch {
    // Corrupt data or storage disabled: behave as if there are no scores.
    return []
  }
}

/**
 * Adds a score and keeps only the fastest ones.
 *
 * @param {string} name - Player nickname.
 * @param {number} time - Total time in seconds.
 */
export function saveHighScore (name, time) {
  const scores = [...getHighScores(), { name, time }]
    .sort((a, b) => a.time - b.time)
    .slice(0, MAX_SCORES)

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scores))
  } catch {
    // Storage full or disabled: the game still works, the score just is not kept.
  }
}
