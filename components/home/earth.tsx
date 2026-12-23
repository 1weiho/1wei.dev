'use client'

import { land, taiwan } from './coastlines'
import {
  camera,
  circle,
  lerp,
  line,
  mod,
  sample,
  TAU,
  type Vec2,
  type Vec3,
} from './project-scenes/geometry'
import { Drawing, paint, type Mark } from './project-scenes/scene'
import { useSpring } from '@react-spring/web'
import { useRef } from 'react'

// A wireframe globe, drawn with the same pen as the project scenes.

const SIZE = 560
const CENTER: Vec2 = [SIZE / 2, SIZE / 2]
const RADIUS = 236
/** Where the globe faces before it is dragged, a little west of Taiwan. */
const LONGITUDE = 108
const TILT = 0.3
const GRID = 15

const radians = (degrees: number) => (degrees / 360) * TAU

const onSphere = ([longitude, latitude]: Vec2): Vec3 => {
  const [lon, lat] = [radians(longitude), radians(latitude)]
  return [
    Math.cos(lat) * Math.sin(lon),
    Math.sin(lat),
    Math.cos(lat) * Math.cos(lon),
  ]
}

const range = (from: number, to: number, step: number) =>
  sample((to - from) / step, (a) => lerp(from, to, a))

const meridians = range(-180, 180 - GRID, GRID).map((lon) =>
  sample(30, (a) => onSphere([lon, lerp(-75, 75, a)])),
)
const parallels = range(-75, 75, GRID).map((lat) =>
  sample(90, (a) => onSphere([lerp(-180, 180, a), lat])),
)
const equator = sample(90, (a) => onSphere([lerp(-180, 180, a), 0]))

const coasts = land.map((ring) => [...ring, ring[0]].map(onSphere))
const home = [...taiwan, taiwan[0]].map(onSphere)

/** Ring on the surface around Taiwan, `radius` in degrees. */
const halo = (radius: number) => {
  const [lon, lat] = [radians(120.96), radians(23.7)]
  const point = onSphere([120.96, 23.7])
  const east: Vec3 = [Math.cos(lon), 0, -Math.sin(lon)]
  const north: Vec3 = [
    -Math.sin(lat) * Math.sin(lon),
    Math.cos(lat),
    -Math.sin(lat) * Math.cos(lon),
  ]
  const reach = radians(radius)
  return sample(48, (a) => {
    const [cos, sin] = [Math.cos(a * TAU), Math.sin(a * TAU)]
    return point.map(
      (value, i) =>
        value * Math.cos(reach) +
        (east[i] * cos + north[i] * sin) * Math.sin(reach),
    ) as Vec3
  })
}
const inner = halo(4)
const outer = halo(7)

/** Moves a point onto the outline of the globe. */
const toHorizon = ([x, y]: number[]): Vec2 => {
  const [dx, dy] = [x - CENTER[0], y - CENTER[1]]
  const scale = RADIUS / (Math.hypot(dx, dy) || 1)
  return [CENTER[0] + dx * scale, CENTER[1] + dy * scale]
}

/** The stretches of a projected line on the near side of the globe. */
const near = (points: Vec3[]) => {
  const runs: number[][][] = []
  let run: number[][] = []
  points.forEach((point, i) => {
    const previous = points[i - 1]
    if (previous && previous[2] >= 0 !== point[2] >= 0) {
      const amount = previous[2] / (previous[2] - point[2])
      run.push(
        toHorizon([
          lerp(previous[0], point[0], amount),
          lerp(previous[1], point[1], amount),
        ]),
      )
    }
    if (point[2] >= 0) {
      run.push(point)
    } else if (run.length) {
      runs.push(run)
      run = []
    }
  })
  if (run.length) runs.push(run)
  return runs
}

const stroke = (points: Vec3[]) =>
  near(points)
    .map((run) => line(run))
    .join('')

const angleOf = ([x, y]: number[]) => Math.atan2(y - CENTER[1], x - CENTER[0])

/**
 * The visible part of a closed, clockwise ring. Where the ring dips behind the
 * globe, the area is bounded by the horizon, followed clockwise until the ring
 * comes back up.
 */
const area = (ring: Vec3[]) => {
  const runs = near(ring)
  if (!runs.length) return ''
  if (ring.every(([, , depth]) => depth >= 0)) return line(ring, true)
  // The ring starts on the near side, so its first and last run are one
  if (ring[0][2] >= 0) runs[0] = [...runs.pop()!, ...runs[0]]

  const pending = new Set(runs)
  const shapes: string[] = []
  for (const first of runs) {
    if (!pending.has(first)) continue
    const outline: number[][] = []
    let run = first
    do {
      pending.delete(run)
      outline.push(...run)
      const exit = angleOf(run.at(-1)!)
      const gap = (next: number[][]) => mod(angleOf(next[0]) - exit, TAU)
      run = [first, ...pending].reduce((a, b) => (gap(b) < gap(a) ? b : a))
      const sweep = gap(run)
      outline.push(
        ...sample(Math.ceil(sweep / radians(3)) + 1, (a): Vec2 => [
          CENTER[0] + Math.cos(exit + sweep * a) * RADIUS,
          CENTER[1] + Math.sin(exit + sweep * a) * RADIUS,
        ]),
      )
    } while (run !== first)
    shapes.push(line(outline, true))
  }
  return shapes.join('')
}

const draw = (rotation: number): Mark[] => {
  const project = camera({
    yaw: rotation - radians(LONGITUDE),
    pitch: TILT,
    scale: RADIUS,
    origin: CENTER,
  })
  const strokes = (lines: Vec3[][]) =>
    lines.map((points) => stroke(points.map(project))).join('')
  const shores = coasts.map((ring) => ring.map(project))
  const taiwan = home.map(project)

  return [
    { d: circle(CENTER, RADIUS), fill: 0 },
    { d: strokes([...meridians, ...parallels]), stroke: 0.14, width: 1 },
    { d: strokes([equator]), stroke: 0.4, width: 1 },
    { d: shores.map(area).join(''), fill: 0 },
    { d: shores.map(stroke).join(''), stroke: 1 },
    { d: circle(CENTER, RADIUS), stroke: 1, width: 1.5 },
    { d: strokes([outer]), stroke: 0.3, width: 1 },
    { d: strokes([inner]), stroke: 0.6, width: 1 },
    { d: area(taiwan), fill: 1 },
    { d: stroke(taiwan), stroke: 1, width: 1 },
  ]
}

const Earth = () => {
  const groupRef = useRef<SVGGElement>(null)
  const grab = useRef<number | null>(null)
  const travelled = useRef(0)
  const [, api] = useSpring(() => ({
    rotation: 0,
    config: { mass: 1, tension: 280, friction: 40, precision: 0.001 },
    onChange: ({ value }) => {
      if (groupRef.current) paint(groupRef.current, draw(value.rotation))
    },
  }))

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    grab.current = event.clientX - travelled.current
  }

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (grab.current === null || !event.isPrimary) return
    const delta = event.clientX - grab.current
    // Swipes on touch screens are shorter, so they turn the globe further
    const reach = event.pointerType === 'touch' ? 100 : 200
    travelled.current = delta
    api.start({ rotation: delta / reach })
  }

  const release = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.isPrimary) grab.current = null
  }

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      className="block w-full max-w-[560px] cursor-grab touch-pan-y select-none active:cursor-grabbing"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <Drawing ref={groupRef} marks={draw(0)} />
    </svg>
  )
}

export default Earth
