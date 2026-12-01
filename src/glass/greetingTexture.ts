import { defaults, type Card } from '../card/model'

const graphemes = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : null

function lines(context: CanvasRenderingContext2D, text: string, width: number) {
  const result: string[] = []
  let current = ''
  for (const word of text.split(' ')) {
    const combined = current ? current + ' ' + word : word
    if (context.measureText(combined).width <= width) {
      current = combined
      continue
    }
    if (current) result.push(current)
    current = ''
    const characters = graphemes ? Array.from(graphemes.segment(word), ({ segment }) => segment) : Array.from(word)
    for (const segment of characters) {
      if (current && context.measureText(current + segment).width > width) {
        result.push(current)
        current = ''
      }
      current += segment
    }
  }
  if (current) result.push(current)
  return result
}

function measureGreeting(context: CanvasRenderingContext2D, card: Card, span: number, width: number, height: number, compact: boolean, scale: number) {
  const classic = card.headline === defaults.headline
  const headline = classic ? 'New Year' : card.headline
  let titleSize = Math.min(114, span / (classic ? 4.85 : 5.8), height * 0.176) * scale
  context.font = titleSize + 'px Prata, Georgia, serif'
  let title = lines(context, headline, span)
  while (title.length > 2 && titleSize > 23 * scale) {
    titleSize *= 0.93
    context.font = titleSize + 'px Prata, Georgia, serif'
    title = lines(context, headline, span)
  }
  const labelSize = Math.max(13, Math.min(19, width * 0.017)) * scale
  const labelHeight = classic ? labelSize + (compact ? 13 : 18) * scale : 0
  const titleStep = titleSize * 1.12
  const titleGap = (compact ? 18 : 22) * scale
  const recipientSize = (compact ? 14 : 16) * scale
  context.font = '600 ' + recipientSize + 'px Inter, sans-serif'
  const recipient = card.recipient ? lines(context, 'For ' + card.recipient, span) : []
  const recipientStep = recipientSize * 1.45
  const recipientGap = recipient.length ? 7 * scale : 0
  const bodySize = (compact ? 17 : 19) * scale
  context.font = bodySize + 'px Inter, sans-serif'
  const bodyWidth = Math.min(span, compact ? 258 : 365)
  const body = lines(context, card.message, bodyWidth)
  const bodyStep = bodySize * 1.52
  const totalHeight = labelHeight + title.length * titleStep + titleGap + recipient.length * recipientStep + recipientGap + body.length * bodyStep
  return { labelSize, labelHeight, title, titleSize, titleStep, titleGap, recipient, recipientSize, recipientStep, recipientGap, body, bodySize, bodyStep, totalHeight }
}

export function paintGreeting(canvas: HTMLCanvasElement, width: number, height: number, card: Card) {
  const scale = Math.min(1.5, 1320 / Math.max(width, height))
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext('2d')
  if (!context) return
  context.scale(scale, scale)
  context.textBaseline = 'top'
  const compact = width / height < 1.10
  const x = width * (compact ? 0.11 : 0.101)
  const span = width * (compact ? 0.79 : 0.52)
  let layout = measureGreeting(context, card, span, width, height, compact, 1)
  for (let fit = 0.93; layout.totalHeight > height * 0.80 && fit >= 0.49; fit *= 0.93) {
    layout = measureGreeting(context, card, span, width, height, compact, fit)
  }
  let y = Math.min(height * (compact ? 0.23 : 0.30), height * 0.92 - layout.totalHeight)

  if (layout.labelHeight) {
    context.font = '600 ' + layout.labelSize + 'px Inter, sans-serif'
    context.fillStyle = '#f5dfb8'
    let letterX = x + 2
    for (const letter of 'HAPPY') {
      context.fillText(letter, letterX, y)
      letterX += context.measureText(letter).width + layout.labelSize * 0.36
    }
    y += layout.labelHeight
  }

  context.font = layout.titleSize + 'px Prata, Georgia, serif'
  const gold = context.createLinearGradient(x, y, x, y + layout.titleStep * (layout.title.length + 0.3))
  gold.addColorStop(0, '#fff4d8')
  gold.addColorStop(0.62, '#fae6be')
  gold.addColorStop(1, '#d7ab77')
  context.fillStyle = gold
  context.shadowColor = '#071522c0'
  context.shadowBlur = layout.titleSize * 0.23
  context.shadowOffsetY = 3
  for (const line of layout.title) {
    context.fillText(line, x, y, span)
    y += layout.titleStep
  }
  y += layout.titleGap
  context.shadowBlur = 9
  context.shadowOffsetY = 1

  context.font = '600 ' + layout.recipientSize + 'px Inter, sans-serif'
  context.fillStyle = '#ffe7bb'
  for (const line of layout.recipient) {
    context.fillText(line, x + 2, y, span)
    y += layout.recipientStep
  }
  y += layout.recipientGap

  context.font = layout.bodySize + 'px Inter, sans-serif'
  context.fillStyle = '#f5e9d6'
  for (const line of layout.body) {
    context.fillText(line, x + 2, y, span)
    y += layout.bodyStep
  }
}
