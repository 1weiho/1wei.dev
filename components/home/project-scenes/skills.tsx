'use client'

import {
  circle,
  clamp,
  lerp,
  line,
  phase,
  sample,
  smooth,
  TAU,
  type Vec2,
} from './geometry'
import Scene, { type Draw, type Mark } from './scene'

// Skills as the tools of a pocket knife: they fold away, the knife takes a
// spin, and they snap back out one by one.

const PERIOD = 6
const TILT = 0.16
const HALF = 62
const RADIUS = 25
/** From the front half of the handle to the back one, tools sit in between. */
const THICKNESS: Vec2 = [-7, 8]
const CORKSCREW = { from: 20, to: 92, turns: 4, radius: 9 }

/** Shoots past the end before settling. */
const overshoot = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2

interface Tool {
  /** End of the handle it is hinged to. */
  end: -1 | 1
  /** Angle when folded out. It folds in along the handle. */
  open: number
  outline: Vec2[]
  detail?: Vec2[]
  corkscrew?: boolean
}

// Drawn along the x axis, starting from the hinge
const tools: Tool[] = [
  // Bottle opener
  {
    end: 1,
    open: 0.2 * Math.PI,
    outline: [
      [0, -9],
      [40, -9],
      [44, 1],
      [55, 1],
      [60, -9],
      [76, -9],
      [80, -5],
      [80, 9],
      [0, 9],
    ],
  },
  // Corkscrew
  {
    end: 1,
    open: 0.44 * Math.PI,
    outline: [
      [0, -5],
      [CORKSCREW.from, -5],
      [CORKSCREW.from, 5],
      [0, 5],
    ],
    corkscrew: true,
  },
  // Screwdriver
  {
    end: -1,
    open: 0.52 * Math.PI,
    outline: [
      [0, -6],
      [62, -6],
      [72, -10],
      [90, -7],
      [90, 7],
      [72, 10],
      [62, 6],
      [0, 6],
    ],
  },
  // Blade
  {
    end: -1,
    open: 0.8 * Math.PI,
    outline: [
      [0, 10],
      [70, 10],
      ...sample(12, (a): Vec2 => [70 + 42 * a, 10 - 20 * a ** 2.2]),
      [0, -10],
    ],
    detail: [
      [30, -4],
      [54, -4],
    ],
  },
]

const handle = [1, -1].flatMap((side) =>
  sample(16, (a): Vec2 => {
    const angle = (a - 0.5) * Math.PI
    return [
      side * (HALF + Math.cos(angle) * RADIUS),
      side * Math.sin(angle) * RADIUS,
    ]
  }),
)

const sparkle = sample(32, (a): Vec2 => {
  const angle = a * TAU
  return [Math.cos(angle) ** 3 * 14, Math.sin(angle) ** 3 * 14]
})

/** The wire of the corkscrew, as half turns on its near and far side. */
const corkscrew = (twist: number) => {
  const { from, to, turns, radius } = CORKSCREW
  const halves = turns * 2
  const offset = (twist / Math.PI) % 2
  return Array.from({ length: halves + 2 }, (_, i) => {
    const start = clamp((i - offset) / halves)
    const end = clamp((i + 1 - offset) / halves)
    const points = sample(12, (a): Vec2 => {
      const along = lerp(start, end, a)
      const width = radius * Math.min(1, along * 6, (1 - along) * 5)
      return [
        lerp(from, to, along),
        Math.cos((along * halves + offset) * Math.PI) * width,
      ]
    })
    return { points, near: i % 2 === 0, visible: end > start }
  }).filter(({ visible }) => visible)
}

const draw: Draw = (time, [lookX, lookY]) => {
  const turn = TILT + phase(time, 1.35, 2.55) * TAU - lookX * 0.08
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)]
  // Centered on the whole drawing when open, on the handle when closed
  const closed = phase(time, 0.8, 1.6, smooth) * (1 - phase(time, 2.3, 3.4))
  const originX = lerp(201, 180, closed)
  const originY = lerp(158, 120, closed) + lookY * 4

  /** Knife space, with y up, to screen. `depth` goes from front to back. */
  const place = ([x, y]: Vec2, depth = 0): Vec2 => {
    const [px, py] = [x + THICKNESS[0] * depth, y + THICKNESS[1] * depth]
    return [originX + px * cos - py * sin, originY - (px * sin + py * cos)]
  }

  const unfolded = tools.flatMap((tool, i): Mark[] => {
    const { end, open, outline, detail } = tool
    const folded = end === 1 ? Math.PI : 0
    const foldIn = phase(time, 0.1 + i * 0.14, 0.8 + i * 0.14)
    const foldOut = phase(time, 2.6 + i * 0.4, 3.2 + i * 0.4, overshoot)
    const angle = lerp(open, folded, foldIn - foldOut)
    const [toolSin, toolCos] = [Math.sin(angle), Math.cos(angle)]
    const swing = ([x, y]: Vec2) =>
      place(
        [end * HALF + x * toolCos - y * toolSin, x * toolSin + y * toolCos],
        0.5,
      )

    const marks: Mark[] = [
      { d: line(outline.map(swing), true), stroke: 1, fill: 0 },
    ]
    if (detail) marks.push({ d: line(detail.map(swing)), stroke: 0.5 })
    if (tool.corkscrew) {
      const wire = corkscrew(phase(time, 3.2, 5.8, smooth) * TAU * 3)
      for (const { points, near } of wire) {
        marks.push({
          d: line(points.map(swing)),
          stroke: near ? 1 : 0.4,
          width: 1.5,
        })
      }
    }
    return marks
  })

  return [
    {
      d: line(
        handle.map((point) => place(point, 1)),
        true,
      ),
      stroke: 0.45,
      fill: 0,
    },
    ...unfolded,
    {
      d: line(
        handle.map((point) => place(point)),
        true,
      ),
      stroke: 1,
      fill: 0,
    },
    {
      d: line(
        sparkle.map((point) => place(point)),
        true,
      ),
      fill: 1,
    },
    { d: circle(place([-HALF, 0]), 5), stroke: 1 },
    { d: circle(place([HALF, 0]), 5), stroke: 1 },
  ]
}

const SkillsScene = () => <Scene draw={draw} period={PERIOD} />

export default SkillsScene
