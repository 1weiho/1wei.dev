'use client'

import {
  camera,
  circle,
  clamp,
  lerp,
  line,
  linear,
  mod,
  phase,
  sample,
  smooth,
  TAU,
  type Vec3,
} from './geometry'
import Scene, { type Draw, type Mark } from './scene'

// A sandbox to throw things around in: a ball bounces off the walls of a glass
// box while the sand on its floor records every hit.

const BALL = 0.13
const REACH = 1 - BALL
const GRID = 12
const PERIOD = 8
const LAUNCH = 0.15
const SETTLE = 6.6

/** Height of each hop. The time in the air follows from it. */
const hops = [1.1, 1.62, 1.45, 1.2, 0.8, 0.4, 0.12]
const airtime = hops.reduce((sum, height) => sum + Math.sqrt(height), 0)

const triangle = (cycles: number) => Math.abs(mod(cycles + 0.75, 1) * 4 - 2) - 1

/** Constant speed with a soft start and stop. */
const glide = (time: number) => {
  const p = phase(time, LAUNCH, SETTLE, linear)
  const ramp = 0.18
  const area = 1 - ramp
  if (p < ramp) return p ** 2 / (2 * ramp) / area
  if (p > 1 - ramp) return 1 - (1 - p) ** 2 / (2 * ramp) / area
  return (p - ramp / 2) / area
}

const landings: number[] = []
hops.reduce((start, height) => {
  const end = start + (Math.sqrt(height) / airtime) * (SETTLE - LAUNCH)
  landings.push(end)
  return end
}, LAUNCH)

const ballAt = (time: number): Vec3 => {
  const now = mod(time, PERIOD)
  const travel = glide(now)
  const hop = landings.findIndex((end) => now < end)
  let height = 0
  if (hop >= 0 && now > LAUNCH) {
    const start = hop ? landings[hop - 1] : LAUNCH
    const p = (now - start) / (landings[hop] - start)
    height = hops[hop] * 4 * p * (1 - p)
  }
  return [
    triangle(travel * 3) * REACH,
    BALL + height,
    triangle(travel * 2) * REACH,
  ]
}

interface Hit {
  time: number
  at: Vec3
  axis: 0 | 2
}

// Walls are hit whenever the ball turns around on that axis
const wallHits: Hit[] = []
for (let i = 1; i < PERIOD * 240; i++) {
  const [before, now, after] = [i - 1, i, i + 1].map((n) => ballAt(n / 240))
  for (const axis of [0, 2] as const) {
    const turned =
      (now[axis] - before[axis]) * (after[axis] - now[axis]) <= 0 &&
      Math.abs(now[axis]) > REACH * 0.97
    const previous = wallHits.findLast((hit) => hit.axis === axis)
    if (turned && (!previous || i / 240 - previous.time > 0.1)) {
      wallHits.push({ time: i / 240, at: now, axis })
    }
  }
}

const floorHits = [
  { time: LAUNCH, at: ballAt(LAUNCH), force: 0.6 },
  ...landings.map((time, i) => ({
    time,
    at: ballAt(time),
    force: Math.sqrt(hops[i]),
  })),
]

const sandAt = (x: number, z: number, time: number) => {
  let height = 0
  for (const { time: start, at, force } of floorHits) {
    const age = time - start
    if (age <= 0 || age > 1.4) continue
    const reach = Math.hypot(x - at[0], z - at[2])
    const front = age * 1.9
    // A ring travelling outwards that flattens as it ages
    const ring = Math.exp(-(((reach - front) / 0.26) ** 2))
    height += ring * 0.2 * force * (1 - age / 1.4) ** 1.5
  }
  // Pinned to the box along the edges
  return height * (1 - x ** 4) * (1 - z ** 4)
}

const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
]

const draw: Draw = (time, [lookX, lookY]) => {
  // The box looks the same after a quarter turn
  const yaw = 0.52 + (phase(time, 0, PERIOD, smooth) * TAU) / 4 + lookX * 0.2
  const pitch = 0.42 + lookY * 0.12
  const project = camera({ yaw, pitch, scale: 64, origin: [180, 118] })
  const place = ([x, y, z]: Vec3) => project([x, y - 1, z])

  // How much each side faces the viewer, to tell front edges from back ones
  const sides = corners.map(([x0, z0], i) => {
    const [x1, z1] = corners[(i + 1) % 4]
    const [nx, nz] = [(x0 + x1) / 2, (z0 + z1) / 2]
    return (nz * Math.cos(yaw) - nx * Math.sin(yaw)) * Math.cos(pitch)
  })
  const ink = (facing: number) =>
    lerp(0.26, 1, smooth(clamp(facing / 0.24 + 0.5)))

  const back: Mark[] = []
  const front: Mark[] = []
  const edge = (from: Vec3, to: Vec3, facing: number) =>
    (facing > 0 ? front : back).push({
      d: line([place(from), place(to)]),
      stroke: ink(facing),
    })
  corners.forEach(([x0, z0], i) => {
    const [x1, z1] = corners[(i + 1) % 4]
    edge([x0, 0, z0], [x1, 0, z1], sides[i])
    edge([x0, 2, z0], [x1, 2, z1], 1)
    edge([x0, 0, z0], [x0, 2, z0], Math.max(sides[i], sides[(i + 3) % 4]))
  })

  const sand = sample(GRID, (a): Mark[] => {
    const fixed = a * 2 - 1
    if (Math.abs(fixed) === 1) return []
    const row = (along: 'x' | 'z') =>
      line(
        sample(28, (b) => {
          const free = b * 2 - 1
          const [x, z] = along === 'x' ? [free, fixed] : [fixed, free]
          return place([x, sandAt(x, z, time), z])
        }),
      )
    return [
      { d: row('x'), stroke: 0.3, width: 0.9 },
      { d: row('z'), stroke: 0.3, width: 0.9 },
    ]
  }).flat()

  const ripples = wallHits.flatMap(({ time: start, at, axis }): Mark[] =>
    [0, 0.12, 0.24].flatMap((delay) => {
      const age = (time - start - delay) / 0.9
      if (age <= 0 || age >= 1) return []
      const radius = 0.08 + 0.55 * (1 - (1 - age) ** 2)
      const points = sample(40, (a): Vec3 => {
        const slide = clamp(at[2 - axis] + Math.cos(a * TAU) * radius, -1, 1)
        const y = clamp(at[1] + Math.sin(a * TAU) * radius, 0, 2)
        const wall = Math.sign(at[axis])
        return axis === 0 ? [wall, y, slide] : [slide, y, wall]
      })
      return [
        { d: line(points.map(place), true), stroke: 0.7 * (1 - age), width: 1 },
      ]
    }),
  )

  const ball = ballAt(time)
  const trail = sample(14, (a) => place(ballAt(time - a * 0.55)))
  const shadow = 0.06 + 0.08 * (1 - ball[1] / 2)

  return [
    ...back,
    ...sand,
    {
      d: line(
        sample(24, (a) =>
          place([
            ball[0] + Math.cos(a * TAU) * shadow,
            sandAt(ball[0], ball[2], time),
            ball[2] + Math.sin(a * TAU) * shadow,
          ]),
        ),
        true,
      ),
      stroke: 0.6,
      width: 1,
    },
    ...ripples,
    ...trail.slice(1).map((point, i) => ({
      d: line([trail[i], point]),
      stroke: 0.75 * (1 - i / 14),
      width: 1.1,
    })),
    { d: circle(place(ball), BALL * 64), fill: 1 },
    ...front,
  ]
}

const NextSandboxScene = () => <Scene draw={draw} period={PERIOD} />

export default NextSandboxScene
