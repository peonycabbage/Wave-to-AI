// Compare against the last meaningful pose, not just the preceding frame:
// small changes can accumulate, but a held pose should start only once.
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
function changed(hand, old) {
  const scale = distance(hand[0],hand[9])
  const threshold = Math.max(.006, Math.min(.014, scale * .08))
  if (distance(hand[0],old[0]) >= threshold) return true
  return [4,8,12,16,20].some(i => Math.hypot(
    (hand[i].x-hand[0].x)-(old[i].x-old[0].x),
    (hand[i].y-hand[0].y)-(old[i].y-old[0].y)
  ) >= threshold)
}

export function createSignDetector({idleMs = 1350} = {}) {
  let absentSince, anchor = [], active = false, candidate = false, missing = 0, lastMovement
  return {
    lastMovementTime: () => lastMovement,
    end() { active = candidate = false },
    update(hands, now, stableInterim = false) {
      if (!hands.length) {
        absentSince ??= now
        candidate = false
        if (++missing >= 2) anchor = []
      } else {
        absentSince = undefined
        missing = 0
        const moved = hands.some(hand => !anchor.some(old => !changed(hand,old)))
        if (moved && (active || candidate)) {
          anchor = hands
          lastMovement = now
          candidate = false
          if (!active) {
            active = true
            return 'start'
          }
        } else candidate = moved
      }
      // Keep the full pause for held shapes, tracking flicker and uncertain text.
      const handsDown = stableInterim && missing >= 3 && now - absentSince >= 1050
      if (active && (now - lastMovement >= idleMs || handsDown)) {
        active = false
        return 'end'
      }
    },
  }
}
