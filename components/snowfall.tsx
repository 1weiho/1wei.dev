'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'

// It snows all December, in the visitor's time. Months count from 0
const isDecember = (date = new Date()) => date.getMonth() === 11

interface Flake {
  /** Where it enters, 0 → 1 across the page */
  x: number
  radius: number
  /** Falling speed in px per second */
  speed: number
  opacity: number
  /** Share of the canvas height it falls before it is gone */
  reach: number
  sway: number
  swaySpeed: number
  phase: number
}

// One flake for every this many pixels of page width
const SPACING = 65
const MAX_FLAKES = 28

// Flakes start this far above the page so they never pop in
const LEAD = 24

// Different every time a flake falls again, yet always evenly spread
const GOLDEN_RATIO = 0.618034

// White snow can't show on a white page, so it falls through a pale winter sky
// that eases into the page background. A darker sky makes the snow brighter
const SKY = '203 220 238'
const skySteps = 12
const sky = `linear-gradient(to bottom, ${Array.from(
  { length: skySteps + 1 },
  (_, i) => {
    const t = i / skySteps
    const alpha = (1 + Math.cos(Math.PI * t)) / 2
    return `rgb(${SKY} / ${alpha.toFixed(3)}) ${(t * 100).toFixed(2)}%`
  },
).join(', ')})`

const SPRITE_SIZE = 64
const SPRITE_RADIUS = SPRITE_SIZE / 2

const between = (min: number, max: number, t = Math.random()) =>
  min + (max - min) * t

const createFlake = (): Flake => {
  // Mostly small, distant flakes. The closer ones are larger and fall faster
  const depth = Math.random() ** 2
  return {
    x: Math.random(),
    radius: between(2.5, 6, depth),
    speed: between(13, 28, depth) * between(0.85, 1.15),
    opacity: between(0.8, 1, depth),
    reach: between(0.55, 1),
    sway: between(8, 24),
    swaySpeed: between(0.2, 0.45),
    phase: between(0, Math.PI * 2),
  }
}

// A plain white dot with a soft edge
const createSprite = () => {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = SPRITE_SIZE
  const context = sprite.getContext('2d')
  if (!context) return sprite

  const dot = context.createRadialGradient(
    SPRITE_RADIUS,
    SPRITE_RADIUS,
    0,
    SPRITE_RADIUS,
    SPRITE_RADIUS,
    SPRITE_RADIUS,
  )
  dot.addColorStop(0, 'rgb(255 255 255 / 1)')
  dot.addColorStop(0.55, 'rgb(255 255 255 / 1)')
  dot.addColorStop(1, 'rgb(255 255 255 / 0)')
  context.fillStyle = dot
  context.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE)

  return sprite
}

/**
 * Slow snow from the top of the page that melts away before it gets far, so the
 * content below stays clean. Scrolls with the page and sits behind everything.
 */
const Snow = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    const sprite = createSprite()
    const flakes: Flake[] = []
    let width = 0
    let height = 0
    // Start mid-snowfall instead of with an empty sky
    let time = 120
    let last = 0
    let frame = 0

    const draw = () => {
      context.clearRect(0, 0, width, height)

      for (const flake of flakes) {
        const distance = LEAD + height * flake.reach
        const falls = (time * flake.speed) / distance + flake.phase
        const progress = falls % 1
        const entry = (flake.x + Math.floor(falls) * GOLDEN_RATIO) % 1

        const angle = time * flake.swaySpeed + flake.phase
        const sway = Math.sin(angle) + Math.sin(angle * 1.7) * 0.35
        const x = entry * width + sway * flake.sway
        const y = progress * distance - LEAD

        // Smoothstep from fully there to gone over the rest of the fall
        const fade = Math.max(0, (progress - 0.3) / 0.7)
        context.globalAlpha = flake.opacity * (1 - fade * fade * (3 - 2 * fade))

        const { radius } = flake
        const size = radius * 2
        context.drawImage(sprite, x - radius, y - radius, size, size)
      }
    }

    const tick = (now: number) => {
      // Capped, so the snow carries on where it was after a pause
      time += Math.min((now - last) / 1000, 1 / 20)
      last = now
      draw()
      frame = requestAnimationFrame(tick)
    }

    const resizeObserver = new ResizeObserver(() => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      const scale = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      context.setTransform(scale, 0, 0, scale, 0, 0)

      const count = Math.min(Math.round(width / SPACING), MAX_FLAKES)
      while (flakes.length < count) flakes.push(createFlake())
      flakes.length = count
      // Resizing clears the canvas, redraw right away to avoid a flicker
      draw()
    })
    resizeObserver.observe(canvas)

    // Rest while scrolled away. Also covers reduced motion, where the snow is
    // hidden and so never in view
    const viewObserver = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame)
      if (!entries[entries.length - 1].isIntersecting) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    })
    viewObserver.observe(canvas)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      viewObserver.disconnect()
    }
  }, [])

  // Absolute rather than fixed: Safari 26 colors its status bar from the fixed
  // element at the viewport top, see `TopBlur`
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] animate-in duration-[6000ms] fade-in motion-reduce:hidden md:h-[560px] print:hidden"
      style={{ backgroundImage: sky }}
    >
      <canvas ref={canvasRef} className="size-full" />
    </div>
  )
}

const subscribe = () => () => {}

// Pages are prerendered, so the date can only be checked in the browser. The
// server always renders no snow
const Snowfall = () => {
  const snowing = useSyncExternalStore(
    subscribe,
    () => isDecember(),
    () => false,
  )
  return snowing ? <Snow /> : null
}

export default Snowfall
