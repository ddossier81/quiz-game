// Per-question countdown.

/**
 * Counts down whole seconds and reports when time runs out.
 */
export class Countdown {
  #intervalId = null
  #onTick
  #onTimeout

  /**
   * @param {(secondsLeft: number) => void} onTick - Called immediately and then once per second.
   * @param {() => void} onTimeout - Called once when the countdown reaches zero.
   */
  constructor (onTick, onTimeout) {
    this.#onTick = onTick
    this.#onTimeout = onTimeout
  }

  /**
   * Starts (or restarts) the countdown.
   *
   * @param {number} seconds - Seconds to count down from.
   */
  start (seconds) {
    this.stop()

    // Working from a deadline keeps the countdown honest when the tab is throttled.
    const deadline = Date.now() + seconds * 1000
    const tick = () => {
      const secondsLeft = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      this.#onTick(secondsLeft)

      if (secondsLeft === 0) {
        this.stop()
        this.#onTimeout()
      }
    }

    tick()
    this.#intervalId = setInterval(tick, 250)
  }

  /** Stops the countdown without triggering the timeout callback. */
  stop () {
    clearInterval(this.#intervalId)
    this.#intervalId = null
  }
}
