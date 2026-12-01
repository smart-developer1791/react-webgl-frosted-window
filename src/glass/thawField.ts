export type Point = { x: number; y: number }

export const fieldSize = 224

export function createThawField() {
  const length = fieldSize * fieldSize
  let clearance = new Float32Array(length)
  let next = new Float32Array(length)
  const moisture = new Float32Array(length)
  const bytes = new Uint8Array(length * 2)
  let dirty = true
  let active = false

  function stroke(from: Point, to: Point, width: number, height: number, radius: number) {
    const left = Math.max(0, Math.floor((Math.min(from.x, to.x) - radius / width) * fieldSize))
    const right = Math.min(fieldSize - 1, Math.ceil((Math.max(from.x, to.x) + radius / width) * fieldSize))
    const top = Math.max(0, Math.floor((Math.min(from.y, to.y) - radius / height) * fieldSize))
    const bottom = Math.min(fieldSize - 1, Math.ceil((Math.max(from.y, to.y) + radius / height) * fieldSize))
    const x0 = from.x * width
    const y0 = from.y * height
    const dx = to.x * width - x0
    const dy = to.y * height - y0
    const span = Math.max(0.01, dx * dx + dy * dy)
    const reach = radius * radius

    for (let row = top; row <= bottom; row++) {
      const y = (row + 0.5) * height / fieldSize - y0
      for (let column = left; column <= right; column++) {
        const x = (column + 0.5) * width / fieldSize - x0
        const t = Math.max(0, Math.min(1, (x * dx + y * dy) / span))
        const nearestX = x - t * dx
        const nearestY = y - t * dy
        const distance = nearestX * nearestX + nearestY * nearestY
        if (distance >= reach) continue
        const edge = Math.min(1, (1 - distance / reach) * 2.35)
        const thaw = edge * edge * (3 - 2 * edge)
        const cell = row * fieldSize + column
        clearance[cell] = Math.max(clearance[cell], thaw)
        moisture[cell] = Math.max(moisture[cell], Math.min(1, edge * 1.5))
      }
    }
    dirty = active = true
  }

  function cool(seconds: number) {
    if (!active) return
    let remaining = false
    for (let row = 0; row < fieldSize; row++) {
      const previous = Math.max(row - 1, 0) * fieldSize
      const following = Math.min(row + 1, fieldSize - 1) * fieldSize
      const offset = row * fieldSize
      for (let column = 0; column < fieldSize; column++) {
        const i = offset + column
        const temperature = clearance[i]
        if (temperature === 0 && moisture[i] === 0) {
          next[i] = 0
          continue
        }
        const neighbour = Math.min(
          clearance[previous + column], clearance[following + column],
          clearance[offset + Math.max(0, column - 1)], clearance[offset + Math.min(fieldSize - 1, column + 1)],
        )
        // The edge loses heat to adjacent ice. The centre stays clear long enough to read.
        const variation = 0.80 + ((column * 23 + row * 41) % 43) / 100
        const heatLoss = (0.027 + (temperature - neighbour) * 1.85) * seconds * variation
        next[i] = Math.max(0, temperature - heatLoss)
        moisture[i] = Math.max(0, moisture[i] - seconds * 0.145)
        if (next[i] > 0 || moisture[i] > 0) remaining = true
      }
    }
    const previousClearance = clearance
    clearance = next
    next = previousClearance
    active = remaining
    dirty = true
  }

  function pixels() {
    if (!dirty) return null
    dirty = false
    for (let i = 0; i < length; i++) {
      bytes[i * 2] = Math.round(clearance[i] * 255)
      bytes[i * 2 + 1] = Math.round(moisture[i] * 255)
    }
    return bytes
  }

  function reset() {
    clearance.fill(0)
    moisture.fill(0)
    dirty = true
    active = false
  }

  return { stroke, cool, pixels, reset }
}
