type Tip = { x: number; y: number }

export function makeCrystals(aspect: number) {
  const texture = document.createElement('canvas')
  const scale = 920 / Math.max(1, aspect)
  texture.width = Math.round(scale * aspect)
  texture.height = Math.round(scale)
  const context = texture.getContext('2d')
  if (!context) return texture
  const ctx = context
  const w = texture.width
  const h = texture.height
  const unit = Math.min(w, h)
  let seed = 12027
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }

  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'

  function grow(start: Tip, direction: number, length: number, strength: number, stage: number) {
    const bend = (random() - 0.5) * length * 0.31
    const forwardX = Math.cos(direction)
    const forwardY = Math.sin(direction)
    const rootWidth = 0.49 + length * (stage === 2 ? 0.009 : 0.016)
    const position = (t: number) => ({
      x: start.x + forwardX * length * t - forwardY * bend * Math.sin(t * Math.PI),
      y: start.y + forwardY * length * t + forwardX * bend * Math.sin(t * Math.PI),
    })

    for (let step = 0; step < 9; step++) {
      const t = step / 9
      const from = position(t)
      const to = position((step + 1) / 9)
      ctx.beginPath()
      ctx.moveTo(from.x, from.y)
      ctx.lineTo(to.x, to.y)
      ctx.lineWidth = Math.max(0.38, rootWidth * (1 - t * 0.71))
      ctx.strokeStyle = 'rgba(255,255,255,' + (strength * (0.73 + random() * 0.24)) + ')'
      ctx.stroke()
    }

    if (stage === 0 || length < 8) return
    const count = stage === 2 ? 13 + Math.floor(random() * 5) : 4 + Math.floor(random() * 3)
    for (let branch = 1; branch <= count; branch++) {
      const fraction = (branch + (random() - 0.5) * 0.4) / (count + 1)
      const tip = position(fraction)
      const currentDirection = direction + Math.atan2(Math.PI * bend * Math.cos(fraction * Math.PI), length)
      const breadth = length * Math.pow(1 - fraction, 0.76) * (0.26 + random() * 0.20)
      for (const side of [-1, 1]) {
        grow(tip, currentDirection + side * (0.66 + random() * 0.40), breadth * (0.73 + random() * 0.37),
          strength * (0.81 + random() * 0.20), stage - 1)
      }
    }
  }

  for (let i = 0; i < 117; i++) {
    const side = i % 4
    const ratio = random()
    const depth = unit * (random() ** 2) * 0.057
    const point = side === 0 ? { x: ratio * w, y: depth }
      : side === 1 ? { x: w - depth, y: ratio * h }
      : side === 2 ? { x: ratio * w, y: h - depth }
      : { x: depth, y: ratio * h }
    const direction = Math.PI / 2 + side * Math.PI / 2 + (random() - 0.5) * 1.8
    const length = unit * (0.024 + random() ** 2.6 * 0.13)
    grow(point, direction, length, 0.16 + random() * 0.48, length > unit * 0.055 ? 2 : 1)
  }

  // Larger fern crystals meet the light in opposite corners of the pane.
  grow({ x: w * 0.99, y: h * 0.065 }, 2.36, unit * 0.24, 0.81, 2)
  grow({ x: w * 0.025, y: h * 0.99 }, -1.05, unit * 0.29, 0.78, 2)
  grow({ x: w * 0.071, y: h * 0.99 }, -1.22, unit * 0.22, 0.68, 2)
  grow({ x: w * 0.97, y: h * 0.90 }, 3.63, unit * 0.17, 0.60, 2)

  for (let i = 0; i < 3900; i++) {
    const x = random() * w
    const y = random() * h
    const distance = Math.min(x, y, w - x, h - y) / unit
    if (random() > Math.exp(-distance * 12)) continue
    const size = 0.4 + random() ** 5 * 2
    ctx.fillStyle = 'rgba(255,255,255,' + (0.035 + random() * 0.23) + ')'
    ctx.fillRect(x, y, size, size)
  }

  return texture
}
