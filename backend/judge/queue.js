import { ApiError } from '../utils/ApiError.js'

/** Runs a few jobs at once and gives each one a slot number that no other running job has. */
export class SlotQueue {
  constructor(slots, maxWaiting) {
    this.free = Array.from({ length: slots }, (_, i) => i)
    this.maxWaiting = maxWaiting
    this.waiting = []
  }

  get isFull() {
    return this.waiting.length >= this.maxWaiting
  }

  async run(job, { force = false } = {}) {
    if (!this.free.length) {
      if (this.isFull && !force) {
        throw new ApiError(503, 'The judge is busy. Try again in a few seconds.')
      }
      await new Promise((resolve) => this.waiting.push(resolve))
    }
    const slot = this.free.pop()
    try {
      return await job(slot)
    } finally {
      this.free.push(slot)
      this.waiting.shift()?.()
    }
  }
}
