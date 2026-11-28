// DOM rendering. Every view replaces the content of #app and reports user
// actions through callbacks, so this module knows nothing about game rules.

const app = document.getElementById('app')
const timer = document.getElementById('timer')

/**
 * Creates an element with optional properties and children.
 *
 * @param {string} tag - Tag name.
 * @param {object} [props] - Properties assigned to the element.
 * @param {...(Node|string)} children - Child nodes or text.
 * @returns {HTMLElement} the element
 */
function el (tag, props = {}, ...children) {
  const element = Object.assign(document.createElement(tag), props)
  element.append(...children)
  return element
}

/**
 * @param {string} label - Button text.
 * @param {() => void} onClick - Click handler.
 * @param {string} [className] - Optional CSS class.
 * @returns {HTMLButtonElement} button
 */
function button (label, onClick, className = '') {
  const element = el('button', { type: 'button', textContent: label, className })
  element.addEventListener('click', onClick)
  return element
}

/**
 * Shows or hides the countdown.
 *
 * @param {number|null} secondsLeft - Seconds to display, or null to hide the timer.
 */
export function renderTimer (secondsLeft) {
  timer.hidden = secondsLeft === null
  timer.textContent = secondsLeft ?? ''
}

/**
 * Start screen with the nickname form.
 *
 * @param {object} handlers - Callbacks.
 * @param {(nickname: string) => void} handlers.onStart - Called with the chosen nickname.
 * @param {() => void} handlers.onShowHighScores - Called when the high score list is requested.
 * @param {string} [nickname] - Nickname to prefill.
 */
export function renderStart ({ onStart, onShowHighScores }, nickname = '') {
  const input = el('input', {
    type: 'text',
    id: 'nickname',
    placeholder: 'Enter your nickname',
    maxLength: 20,
    required: true,
    autocomplete: 'off',
    value: nickname
  })
  input.setAttribute('aria-label', 'Nickname')

  const form = el('form', {},
    input,
    el('button', { type: 'submit', textContent: 'Start Quiz' })
  )
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const name = input.value.trim()
    if (name) onStart(name)
  })

  app.replaceChildren(
    el('h1', { textContent: 'Welcome to the Quiz Game!' }),
    el('p', { textContent: 'Answer every question before the clock runs out. One mistake and it is over.' }),
    form,
    button('Show High Scores', onShowHighScores, 'secondary')
  )
  input.focus()
}

/**
 * A question with either radio alternatives or a free-text field.
 *
 * @param {import('./api.js').Question} question - Question to show.
 * @param {(answer: string) => void} onAnswer - Called once with the submitted answer.
 */
export function renderQuestion (question, onAnswer) {
  const form = el('form', { className: 'question-form' })
  let firstField

  if (question.alternatives) {
    const fieldset = el('fieldset', {})
    fieldset.setAttribute('aria-label', 'Alternatives')

    for (const [key, text] of Object.entries(question.alternatives)) {
      const radio = el('input', { type: 'radio', name: 'answer', value: key, required: true })
      firstField ??= radio
      fieldset.append(el('label', {}, radio, ` ${text}`))
    }
    form.append(fieldset)
  } else {
    firstField = el('input', {
      type: 'text',
      name: 'answer',
      placeholder: 'Type your answer...',
      required: true,
      autocomplete: 'off'
    })
    firstField.setAttribute('aria-label', 'Your answer')
    form.append(firstField)
  }

  const submit = el('button', { type: 'submit', textContent: 'Submit' })
  form.append(submit)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const answer = new FormData(form).get('answer')?.toString().trim()
    if (!answer) return

    // Prevent double submissions while the answer is being checked.
    submit.disabled = true
    onAnswer(answer)
  })

  app.replaceChildren(
    el('p', { className: 'progress', textContent: `Question ${question.id}` }),
    el('h2', { textContent: question.question }),
    form
  )
  firstField.focus()
}

/**
 * Game over screen.
 *
 * @param {string} reason - Why the game ended.
 * @param {object} handlers - Callbacks.
 * @param {() => void} handlers.onRestart - Called when the player wants to try again.
 * @param {() => void} handlers.onShowHighScores - Called when the high score list is requested.
 */
export function renderGameOver (reason, { onRestart, onShowHighScores }) {
  app.replaceChildren(
    el('h2', { textContent: 'Game Over' }),
    el('p', { className: 'error-message', textContent: reason }),
    button('Try Again', onRestart),
    button('View High Scores', onShowHighScores, 'secondary')
  )
}

/**
 * Victory screen.
 *
 * @param {string} nickname - Player nickname.
 * @param {number} time - Total time in seconds.
 * @param {object} handlers - Callbacks.
 * @param {() => void} handlers.onRestart - Called when the player wants to play again.
 * @param {() => void} handlers.onShowHighScores - Called when the high score list is requested.
 */
export function renderVictory (nickname, time, { onRestart, onShowHighScores }) {
  app.replaceChildren(
    el('h2', { textContent: `🎉 Congratulations, ${nickname}!` }),
    el('p', { className: 'result-message', textContent: `You finished in ${formatTime(time)}.` }),
    button('Play Again', onRestart),
    button('View High Scores', onShowHighScores, 'secondary')
  )
}

/**
 * High score list.
 *
 * @param {import('./highscores.js').Score[]} scores - Scores, fastest first.
 * @param {() => void} onBack - Called when the player returns to the start screen.
 */
export function renderHighScores (scores, onBack) {
  const list = scores.length
    ? el('ol', { className: 'highscores' }, ...scores.map((score, index) =>
      el('li', {},
        el('span', { textContent: `${index + 1}. ${score.name}` }),
        el('span', { textContent: formatTime(score.time) })
      )))
    : el('p', { textContent: 'No high scores yet. Be the first!' })

  app.replaceChildren(
    el('h2', { textContent: 'High Scores' }),
    list,
    button('Back to Start', onBack)
  )
}

/**
 * @param {number} seconds - Duration in seconds.
 * @returns {string} for example "12.3 s"
 */
function formatTime (seconds) {
  return `${seconds.toFixed(1)} s`
}
