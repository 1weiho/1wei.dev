'use client'

import { clamp, mod, type Vec2 } from './geometry'
import { useEffect, useRef, type Ref } from 'react'

export const WIDTH = 360
export const HEIGHT = 240

/**
 * One line of a drawing. Tones go from 0 (paper) to 1 (ink), so a shape filled
 * with 0 hides whatever was drawn before it.
 */
export interface Mark {
  d: string
  stroke?: number
  width?: number
  fill?: number
}

/**
 * Draws the scene at `time`, looping seamlessly every `period` seconds. Time 0
 * is the resting pose. `look` is the pointer position, -1 → 1 on both axes.
 */
export type Draw = (time: number, look: Vec2) => Mark[]

const PAPER = 245
const INK = 23

const tone = (value?: number) => {
  if (value === undefined) return 'none'
  const level = Math.round(PAPER + (INK - PAPER) * clamp(value))
  return `rgb(${level} ${level} ${level})`
}

const attributes = ({ d, stroke, width = 1.25, fill }: Mark) => ({
  d,
  stroke: tone(stroke),
  'stroke-width': String(width),
  fill: tone(fill),
})

export const paint = (group: SVGGElement, marks: Mark[]) => {
  while (group.childElementCount < marks.length) {
    group.append(document.createElementNS(group.namespaceURI!, 'path'))
  }
  Array.from(group.children).forEach((path, i) => {
    const next = attributes(marks[i] ?? { d: '' })
    for (const [name, value] of Object.entries(next)) {
      if (path.getAttribute(name) !== value) path.setAttribute(name, value)
    }
  })
}

/** A drawing as rendered markup, ready for `paint` to keep up to date. */
export const Drawing = ({
  ref,
  marks,
}: {
  ref: Ref<SVGGElement>
  marks: Mark[]
}) => (
  <g ref={ref} strokeLinecap="round" strokeLinejoin="round">
    {marks.map((mark, i) => {
      const { 'stroke-width': strokeWidth, ...rest } = attributes(mark)
      // Engines may round trigonometry differently in the last digit
      return (
        <path
          key={i}
          strokeWidth={strokeWidth}
          {...rest}
          suppressHydrationWarning
        />
      )
    })}
  </g>
)

/**
 * Line drawing that rests until its card is hovered or focused, or scrolled
 * into view on touch screens, then runs until it is left alone again.
 */
const Scene = ({ draw, period }: { draw: Draw; period: number }) => {
  const groupRef = useRef<SVGGElement>(null)

  useEffect(() => {
    const group = groupRef.current
    const svg = group?.ownerSVGElement
    if (!group || !svg) return
    const card = svg.closest('a') ?? svg
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

    const reasons = new Set<'hover' | 'focus' | 'view'>()
    const look: Vec2 = [0, 0]
    const lookTarget: Vec2 = [0, 0]
    let time = 0
    let speed = 0
    let last = 0
    let frame = 0

    const tick = (now: number) => {
      const delta = Math.min((now - last) / 1000, 1 / 30)
      last = now
      const playing = reasons.size > 0 && !reducedMotion.matches

      if (playing) {
        speed += (1 - speed) * (1 - Math.exp(-6 * delta))
      } else {
        // Critically damped spring back to the closest resting pose, carrying
        // over the current speed so the motion never snaps
        const offset = time > period / 2 ? time - period : time
        speed += (-25 * offset - 10 * speed) * delta
      }
      time = mod(time + speed * delta, period)

      const follow = 1 - Math.exp(-5 * delta)
      look[0] += ((playing ? lookTarget[0] : 0) - look[0]) * follow
      look[1] += ((playing ? lookTarget[1] : 0) - look[1]) * follow

      const settled =
        !playing &&
        Math.min(time, period - time) < 0.002 &&
        Math.abs(speed) < 0.02 &&
        Math.hypot(...look) < 0.005
      if (settled) {
        time = speed = look[0] = look[1] = 0
      }
      paint(group, draw(time, look))
      frame = settled ? 0 : requestAnimationFrame(tick)
    }

    const toggle = (reason: 'hover' | 'focus' | 'view', on: boolean) => {
      if (on) reasons.add(reason)
      else reasons.delete(reason)
      if (frame || !on || reducedMotion.matches) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const controller = new AbortController()
    const { signal } = controller
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const { left, top, width, height } = svg.getBoundingClientRect()
      lookTarget[0] = clamp(((event.clientX - left) / width) * 2 - 1, -1, 1)
      lookTarget[1] = clamp(((event.clientY - top) / height) * 2 - 1, -1, 1)
      toggle('hover', true)
    }
    card.addEventListener('pointerenter', onPointer as EventListener, {
      signal,
    })
    card.addEventListener('pointermove', onPointer as EventListener, { signal })
    card.addEventListener('pointerleave', () => toggle('hover', false), {
      signal,
    })
    card.addEventListener(
      'focus',
      () => toggle('focus', card.matches(':focus-visible')),
      { signal },
    )
    card.addEventListener('blur', () => toggle('focus', false), { signal })

    const observer = new IntersectionObserver(
      ([entry]) => toggle('view', entry.intersectionRatio >= 0.8),
      { threshold: [0, 0.8] },
    )
    if (matchMedia('(hover: none)').matches) observer.observe(svg)

    return () => {
      controller.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [draw, period])

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="block w-full select-none"
    >
      <Drawing ref={groupRef} marks={draw(0, [0, 0])} />
    </svg>
  )
}

export default Scene
