export function createSignDetector({
  movement = 0.018, idleMs = 1750, minMs = 650, onsetSamples = 2,
} = {}) {
  let previous = [], active, lastMovement, streak = 0, firstMovement
  return {
    lastMovementTime: () => lastMovement,
    update(hands, now) {
      const points = [0, 4, 8, 12, 16, 20]
      const delta = (a, b) => points.reduce((sum, i) =>
        sum + Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y), 0) / points.length
      const moving = hands.some(hand => previous.length === 0 ||
        Math.min(...previous.map(old => delta(hand, old))) >= movement)
      previous = hands
      if (moving) {
        if (!streak) firstMovement = now
        streak++
        lastMovement = now
        if (active === undefined && streak >= onsetSamples) {
          active = firstMovement
          return 'start'
        }
      } else {
        streak = 0
      }
      if (active !== undefined && now - lastMovement >= idleMs) {
        const result = lastMovement - active >= minMs ? 'end' : 'discard'
        active = undefined
        return result
      }
    },
  }
}
