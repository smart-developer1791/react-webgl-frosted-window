export type Card = {
  headline: string
  recipient: string
  message: string
  frost: number
}

export const limits = { headline: 48, recipient: 44, message: 160 }

export const defaults: Card = {
  headline: 'Happy New Year',
  recipient: '',
  message: 'May the year ahead be warm, bright, and full of wonder.',
  frost: 78,
}

const storageKey = 'frosted-window.card.v1'

export function normalizeCard(input: unknown): Card {
  const values = input && typeof input === 'object' ? input as Record<string, unknown> : {}
  const text = (field: keyof typeof limits) => {
    const value = values[field]
    if (typeof value !== 'string') return defaults[field]
    return Array.from(value.normalize('NFC').trim().replace(/\s+/gu, ' ')).slice(0, limits[field]).join('')
  }
  const frost = values.frost

  return {
    headline: text('headline') || defaults.headline,
    recipient: text('recipient'),
    message: text('message'),
    frost: typeof frost === 'number' && Number.isFinite(frost) ? Math.max(20, Math.min(100, Math.round(frost))) : defaults.frost,
  }
}

export function readDraft(): Card {
  try {
    return normalizeCard(JSON.parse(localStorage.getItem(storageKey) ?? 'null'))
  } catch {
    return { ...defaults }
  }
}

export function saveDraft(card: Card) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(normalizeCard(card)))
  } catch {
    // The editor can still be used without browser storage.
  }
}

export function readSharedCard() {
  const params = new URLSearchParams(location.search)
  if (params.get('card') !== '1') return null
  return normalizeCard({
    headline: params.get('headline'),
    recipient: params.get('to'),
    message: params.get('message'),
    frost: params.has('frost') ? Number(params.get('frost')) : undefined,
  })
}

export function shareLink(draft: Card) {
  const card = normalizeCard(draft)
  const url = new URL(location.href)
  const params = new URLSearchParams({ card: '1' })
  if (card.headline !== defaults.headline) params.set('headline', card.headline)
  if (card.recipient) params.set('to', card.recipient)
  if (card.message !== defaults.message) params.set('message', card.message)
  if (card.frost !== defaults.frost) params.set('frost', String(card.frost))
  url.search = params.toString()
  url.hash = ''
  return url.href
}
