import type { Card } from '../card/model'
import { makeCrystals } from './crystals'
import { paintGreeting } from './greetingTexture'
import { fragmentShader, vertexShader } from './material'
import { createThawField, fieldSize, type Point } from './thawField'

function makeProgram(gl: WebGL2RenderingContext) {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader)
      gl.deleteShader(shader)
      throw new Error(log || 'Could not compile the window material.')
    }
    return shader
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexShader)
  let fragment: WebGLShader | undefined
  const program = gl.createProgram()!
  try {
    fragment = compile(gl.FRAGMENT_SHADER, fragmentShader)
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || 'Could not link the window material.')
    }
    return program
  } catch (error) {
    gl.deleteProgram(program)
    throw error
  } finally {
    gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
  }
}

export function createGlass(
  canvas: HTMLCanvasElement,
  photo: HTMLImageElement,
  initial: Card,
  pausedInitially: boolean,
  onPaint: () => void,
) {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
    // A paused pane must keep its last frame available for compositing.
    preserveDrawingBuffer: true,
  })
  if (!context) return null
  const gl = context
  const program = makeProgram(gl)
  gl.useProgram(program)
  const array = gl.createVertexArray()
  gl.bindVertexArray(array)
  const contextUniform = (name: string) => gl.getUniformLocation(program, name)
  const uniforms = {
    crop: contextUniform('crop'),
    cropOffset: contextUniform('cropOffset'),
    aspect: contextUniform('aspect'),
    frost: contextUniform('frost'),
    time: contextUniform('time'),
    clear: contextUniform('clearGlass'),
  }

  const textures = ['panorama', 'crystals', 'thaw', 'greeting'].map((name, index) => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + index)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.uniform1i(contextUniform(name), index)
    return texture
  })

  const painting = document.createElement('canvas')
  const field = createThawField()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let card = initial
  let paused = pausedInitially
  let cleared = false
  let disposed = false
  let ready = false
  let photoReady = false
  let width = 0
  let height = 0
  let crystalAspect = 0
  let frame = 0
  let paintedAt = 0
  let time = 0
  let accumulated = 0
  let needsGreeting = true

  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.activeTexture(gl.TEXTURE2)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, fieldSize, fieldSize, 0, gl.RG, gl.UNSIGNED_BYTE, field.pixels())

  function upload(unit: number, image: HTMLCanvasElement | HTMLImageElement) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  }

  function schedule() {
    if (!frame && !disposed && !document.hidden && photoReady && width > 0 && height > 0) {
      frame = requestAnimationFrame(paint)
    }
  }

  function paint(now: number) {
    frame = 0
    const animated = !paused && !motion.matches
    const elapsed = paintedAt ? now - paintedAt : 0
    if (animated && elapsed > 0 && elapsed < 31) {
      schedule()
      return
    }
    paintedAt = now

    if (animated) {
      const seconds = Math.min(0.085, elapsed / 1000)
      time += seconds
      if (!cleared) {
        accumulated += seconds
        if (accumulated >= 0.049) {
          field.cool(accumulated)
          accumulated = 0
        }
      }
    }

    const pixels = field.pixels()
    if (pixels) {
      gl.activeTexture(gl.TEXTURE2)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, fieldSize, fieldSize, gl.RG, gl.UNSIGNED_BYTE, pixels)
    }

    if (needsGreeting) {
      paintGreeting(painting, width, height, card)
      upload(3, painting)
      needsGreeting = false
    }

    const aspect = width / height
    const imageAspect = photo.naturalWidth / photo.naturalHeight
    const cropX = Math.min(1, aspect / imageAspect)
    const cropY = Math.min(1, imageAspect / aspect)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(uniforms.crop, cropX, cropY)
    gl.uniform2f(uniforms.cropOffset, (1 - cropX) * 0.57, (1 - cropY) * 0.53)
    gl.uniform1f(uniforms.aspect, aspect)
    gl.uniform1f(uniforms.frost, card.frost / 100)
    gl.uniform1f(uniforms.time, time)
    gl.uniform1f(uniforms.clear, Number(cleared))
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    if (!ready) {
      ready = true
      onPaint()
    }
    if (animated) schedule()
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect()
    if (bounds.width <= 0 || bounds.height <= 0) return
    width = bounds.width
    height = bounds.height
    const scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1450000 / (width * height)))
    const bufferWidth = Math.max(1, Math.round(width * scale))
    const bufferHeight = Math.max(1, Math.round(height * scale))
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      canvas.width = bufferWidth
      canvas.height = bufferHeight
    }
    const aspect = width / height
    if (Math.abs(aspect - crystalAspect) > 0.10) {
      crystalAspect = aspect
      upload(1, makeCrystals(aspect))
    }
    needsGreeting = true
    schedule()
  }

  function syncPhoto() {
    if (!photo.complete || !photo.naturalWidth) return
    upload(0, photo)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    photoReady = true
    schedule()
  }

  function syncTiming() {
    cancelAnimationFrame(frame)
    frame = 0
    paintedAt = 0
    schedule()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  motion.addEventListener('change', syncTiming)
  document.addEventListener('visibilitychange', syncTiming)
  photo.addEventListener('load', syncPhoto)
  void Promise.all([document.fonts.load('42px Prata'), document.fonts.load('16px Inter')]).then(() => {
    needsGreeting = true
    schedule()
  }).catch(() => undefined)
  resize()
  syncPhoto()

  return {
    update(latest: Card, pause: boolean) {
      if (card.headline !== latest.headline || card.recipient !== latest.recipient || card.message !== latest.message) {
        needsGreeting = true
      }
      card = latest
      paused = pause
      syncTiming()
    },
    stroke(from: Point, to: Point, radius: number) {
      if (!ready || cleared) return
      field.stroke(from, to, width, height, radius)
      schedule()
    },
    clear() {
      cleared = true
      field.reset()
      schedule()
    },
    restore() {
      cleared = false
      field.reset()
      accumulated = 0
      schedule()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      motion.removeEventListener('change', syncTiming)
      document.removeEventListener('visibilitychange', syncTiming)
      photo.removeEventListener('load', syncPhoto)
      for (const texture of textures) gl.deleteTexture(texture)
      gl.deleteVertexArray(array)
      gl.deleteProgram(program)
    },
  }
}

export type GlassRuntime = NonNullable<ReturnType<typeof createGlass>>
