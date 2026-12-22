'use client'

import {
  camera,
  circle,
  easeIn,
  easeOut,
  lerp,
  line,
  linear,
  phase,
  sample,
  smooth,
  swell,
  TAU,
  type Vec3,
} from './geometry'
import Scene, { type Draw, type Mark } from './scene'

// Bubble tea on a loop: pearls get sucked up the straw, hop out of the top and
// drop back into the cup.

const SCALE = 51
const CUP = { height: 2.6, bottom: 0.74, top: 1.02 }
const SLOPE = (CUP.top - CUP.bottom) / CUP.height
const LEVEL = 1.95
const PEARL = 0.125
const STRAW = {
  from: [-0.22, 0.06, 0.05] as Vec3,
  to: [0.5, 3.45, -0.05] as Vec3,
  radius: 0.17,
}
const JOURNEY = 3
const STAGGER = 0.4

const homes: Vec3[] = [
  [0.22, 0.36, 0.12],
  [-0.2, 0.36, 0.24],
  [0.02, 0.36, -0.26],
  [0.42, 0.36, -0.12],
  [-0.42, 0.36, -0.08],
  ...Array.from({ length: 7 }, (_, i): Vec3 => {
    const angle = (i / 7) * TAU + 0.3
    return [Math.cos(angle) * 0.55, PEARL, Math.sin(angle) * 0.55]
  }),
  [0.14, PEARL, 0.12],
  [-0.16, PEARL, -0.1],
]

const PERIOD = JOURNEY + STAGGER * (homes.length - 1) + 0.3

const between = (from: Vec3, to: Vec3, amount: number): Vec3 => [
  lerp(from[0], to[0], amount),
  lerp(from[1], to[1], amount),
  lerp(from[2], to[2], amount),
]

const landing = (i: number): Vec3 => [
  -0.42 + Math.sin(i * 2.4) * 0.16,
  LEVEL,
  0.1 + Math.cos(i * 1.7) * 0.3,
]
const SPLASH = 0.74 * JOURNEY

const pearlAt = (i: number, time: number): Vec3 => {
  const age = time - i * STAGGER
  const home = homes[i]
  if (age <= 0 || age >= JOURNEY) return home
  const p = age / JOURNEY
  if (p < 0.16) return between(home, STRAW.from, phase(p, 0, 0.16, smooth))
  if (p < 0.46) {
    return between(STRAW.from, STRAW.to, phase(p, 0.16, 0.46, easeIn))
  }
  if (p < 0.74) {
    const fall = phase(p, 0.46, 0.74, linear)
    const point = between(STRAW.to, landing(i), fall)
    point[1] += 4 * 0.85 * fall * (1 - fall)
    return point
  }
  const sink = phase(p, 0.74, 1, easeOut)
  const point = between(landing(i), home, sink)
  point[0] += Math.sin(sink * TAU) * 0.08 * (1 - sink)
  return point
}

const draw: Draw = (time, [lookX, lookY]) => {
  const awake = swell(time, PERIOD)
  const lean =
    Math.sin((time / PERIOD) * TAU * 4) * 0.075 * awake + lookX * 0.05
  const pitch = 0.34 + lookY * 0.08
  const project = camera({
    yaw: 0,
    pitch,
    scale: SCALE,
    origin: [176, 213],
  })
  const [sinLean, cosLean] = [Math.sin(lean), Math.cos(lean)]
  /** Cup space to screen, swaying around the bottom of the cup. */
  const place = ([x, y, z]: Vec3) =>
    project([x * cosLean + y * sinLean, y * cosLean - x * sinLean, z])

  const wall = (angle: number, y: number): Vec3 => {
    const radius = CUP.bottom + SLOPE * y
    return [Math.cos(angle) * radius, y, Math.sin(angle) * radius]
  }
  // Angles at which the side of the cup turns away from the viewer
  const view: Vec3 = [
    -Math.sin(pitch) * sinLean,
    Math.sin(pitch) * cosLean,
    Math.cos(pitch),
  ]
  const facing = Math.atan2(view[2], view[0])
  const spread = Math.acos((SLOPE * view[1]) / Math.hypot(view[0], view[2]))
  const [right, left] = [facing - spread, facing + spread]
  const front = (y: number) =>
    sample(32, (a) => place(wall(lerp(right, left, a), y)))
  const rear = (y: number) =>
    sample(32, (a) => place(wall(lerp(left, right + TAU, a), y)))

  // The tea stays level while the cup sways, so find where it meets the wall
  const tea = (angle: number, ripple = 0): Vec3 => {
    const level =
      LEVEL + ripple + Math.sin(angle * 2 + time * 5) * 0.022 * awake
    const tilt = -Math.cos(angle) * sinLean
    const y = (level - CUP.bottom * tilt) / (SLOPE * tilt + cosLean)
    return wall(angle, y)
  }
  const surface = sample(56, (a) => place(tea(a * TAU)))

  const rings = homes.flatMap((_, i): Mark[] => {
    const age = (time - i * STAGGER - SPLASH) / 0.8
    if (age <= 0 || age >= 1) return []
    const [x, , z] = landing(i)
    const radius = 0.1 + 0.6 * easeOut(age)
    const limit = CUP.bottom + SLOPE * LEVEL - 0.04
    const points = sample(36, (a) => {
      const px = x + Math.cos(a * TAU) * radius
      const pz = z + Math.sin(a * TAU) * radius
      const fit = Math.min(1, limit / Math.hypot(px, pz))
      return place([px * fit, LEVEL - px * fit * -sinLean, pz * fit])
    })
    return [{ d: line(points, true), stroke: 0.7 * (1 - age), width: 1 }]
  })

  // Straw: two edges and an open end, darker where it leaves the cup
  const [startX, startY] = place(STRAW.from)
  const [endX, endY] = place(STRAW.to)
  const length = Math.hypot(endX - startX, endY - startY)
  const across = STRAW.radius * SCALE
  const [nx, ny] = [
    (-(endY - startY) / length) * across,
    ((endX - startX) / length) * across,
  ]
  const strawEdge = (sign: number, from: number, to: number) =>
    [from, to].map((a) => [
      lerp(startX, endX, a) + nx * sign,
      lerp(startY, endY, a) + ny * sign,
    ])
  const flat = Math.sin(pitch)
  const strawTip = line(
    sample(24, (a) => [
      endX + nx * Math.cos(a * TAU) + ny * Math.sin(a * TAU) * flat,
      endY + ny * Math.cos(a * TAU) - nx * Math.sin(a * TAU) * flat,
    ]),
    true,
  )
  const rim =
    (CUP.height - 0.25 - STRAW.from[1]) / (STRAW.to[1] - STRAW.from[1])
  const dip = (LEVEL - STRAW.from[1]) / (STRAW.to[1] - STRAW.from[1])

  const pearls = homes
    .map((_, i) => place(pearlAt(i, time)))
    .sort((a, b) => a[2] - b[2])
    .map((point): Mark => ({
      d: circle(point, PEARL * SCALE),
      stroke: 0,
      width: 1.2,
      fill: 1,
    }))

  return [
    { d: line(rear(CUP.height)), stroke: 1 },
    { d: line(rear(0)), stroke: 0.3 },
    { d: line(surface, true), stroke: 0.55 },
    ...rings,
    {
      d: line(
        [...strawEdge(1, rim, 1), ...strawEdge(-1, rim, 1).reverse()],
        true,
      ),
      fill: 0,
    },
    ...[1, -1].flatMap((sign): Mark[] => [
      { d: line(strawEdge(sign, 0, dip)), stroke: 0.3 },
      { d: line(strawEdge(sign, dip, 1)), stroke: 1 },
    ]),
    { d: strawTip, stroke: 1, fill: 0 },
    ...pearls,
    { d: line(front(CUP.height)), stroke: 1 },
    { d: line(front(CUP.height - 0.12)), stroke: 1, width: 1 },
    { d: line(front(0)), stroke: 1 },
    ...[left, right].map((angle) => ({
      d: line([place(wall(angle, 0)), place(wall(angle, CUP.height))]),
      stroke: 1,
    })),
  ]
}

const FindrinkScene = () => <Scene draw={draw} period={PERIOD} />

export default FindrinkScene
