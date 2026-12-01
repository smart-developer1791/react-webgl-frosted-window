import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import { defaults, type Card } from '../card/model'
import { createGlass, type GlassRuntime } from './runtime'
import type { Point } from './thawField'

export type Backend = 'loading' | 'webgl' | 'static'

type Props = {
  card: Card
  paused: boolean
  cleared: boolean
  backend: Backend
  onBackend: (backend: Backend) => void
  controls: RefObject<GlassRuntime | null>
}

const directions: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const brushRadius = (width: number, height: number) => Math.max(28, Math.min(68, Math.min(width, height) * 0.10))

export function GlassPane({ card, paused, cleared, backend, onBackend, controls }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const guide = useRef<HTMLSpanElement>(null)
  const latest = useRef({ card, paused })
  const contact = useRef<{ id: number; point: Point } | null>(null)
  const keyboard = useRef<Point>({ x: 0.31, y: 0.46 })
  const interactive = backend === 'webgl' && !cleared

  useEffect(() => {
    latest.current = { card, paused }
    controls.current?.update(card, paused)
  }, [card, paused, controls])

  useEffect(() => {
    const screen = canvas.current
    const panorama = image.current
    if (!screen || !panorama) return

    const open = () => {
      const { card, paused } = latest.current
      try {
        controls.current = createGlass(screen, panorama, card, paused, () => onBackend('webgl'))
      } catch (error) {
        console.warn('The WebGL pane could not be drawn.', error)
      }
      if (!controls.current) onBackend('static')
    }
    const lost = (event: Event) => {
      event.preventDefault()
      controls.current?.dispose()
      controls.current = null
      contact.current = null
      onBackend('static')
    }
    const noPhoto = () => onBackend('static')
    screen.addEventListener('webglcontextlost', lost)
    screen.addEventListener('webglcontextrestored', open)
    panorama.addEventListener('error', noPhoto)
    open()
    return () => {
      screen.removeEventListener('webglcontextlost', lost)
      screen.removeEventListener('webglcontextrestored', open)
      panorama.removeEventListener('error', noPhoto)
      controls.current?.dispose()
      controls.current = null
    }
  }, [controls, onBackend])

  function showGuide(point: Point, radius: number) {
    const marker = guide.current
    if (!marker) return
    marker.style.left = point.x * 100 + '%'
    marker.style.top = point.y * 100 + '%'
    marker.style.setProperty('--diameter', radius * 2 + 'px')
    marker.dataset.visible = 'true'
  }

  function hideGuide() {
    if (guide.current) guide.current.dataset.visible = 'false'
  }

  function location(event: PointerEvent<HTMLCanvasElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    return {
      point: {
        x: clamp((event.clientX - box.left) / box.width),
        y: clamp((event.clientY - box.top) / box.height),
      },
      radius: brushRadius(box.width, box.height),
    }
  }

  function start(event: PointerEvent<HTMLCanvasElement>) {
    if (!interactive || event.button !== 0 || contact.current) return
    const { point, radius } = location(event)
    contact.current = { id: event.pointerId, point }
    event.currentTarget.setPointerCapture(event.pointerId)
    controls.current?.stroke(point, point, radius)
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (!interactive) return
    const { point, radius } = location(event)
    if (event.pointerType === 'mouse') showGuide(point, radius)
    const previous = contact.current
    if (previous?.id !== event.pointerId) return
    controls.current?.stroke(previous.point, point, radius)
    previous.point = point
  }

  function stop(event: PointerEvent<HTMLCanvasElement>) {
    if (contact.current?.id === event.pointerId) contact.current = null
  }

  function key(event: KeyboardEvent<HTMLCanvasElement>) {
    const direction = directions[event.key]
    if (!interactive || !direction) return
    event.preventDefault()
    const { width, height } = event.currentTarget.getBoundingClientRect()
    const from = keyboard.current
    const to = { x: clamp(from.x + direction.x * 29 / width), y: clamp(from.y + direction.y * 29 / height) }
    const radius = brushRadius(width, height)
    controls.current?.stroke(from, to, radius)
    keyboard.current = to
    showGuide(to, radius)
  }

  const classic = card.headline === defaults.headline

  return (
    <section className="window-frame" aria-label="Winter window" data-renderer={backend}>
      <div className="window-recess">
        <div className="glass">
          <picture className="outdoors">
            <source media="(max-width: 680px) and (orientation: portrait)" srcSet="/views/alpine-village-portrait.webp" />
            <img className="panorama" ref={image} src="/views/alpine-village.webp" alt="" fetchPriority="high" />
          </picture>
          <div className={backend === 'webgl' ? 'visually-hidden' : 'still-greeting'}>
            <h1>{classic ? <><span>Happy</span> New Year</> : card.headline}</h1>
            {card.recipient && <p className="still-recipient">For {card.recipient}</p>}
            {card.message && <p>{card.message}</p>}
          </div>
          <canvas ref={canvas} className="glass-canvas" tabIndex={interactive ? 0 : undefined}
            aria-label="Frosted glass" aria-describedby={interactive ? 'glass-instructions' : undefined}
            aria-hidden={backend !== 'webgl'} data-interactive={interactive}
            onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}
            onLostPointerCapture={stop} onPointerLeave={hideGuide} onBlur={hideGuide} onKeyDown={key} />
          <span className="brush-guide" ref={guide} aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}
