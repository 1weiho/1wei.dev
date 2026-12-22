'use client'

import {
  camera,
  circle,
  clamp,
  distance,
  easeInOut,
  lengthOf,
  lerp,
  line,
  mod,
  phase,
  sample,
  swell,
  TAU,
  trim,
  type Vec2,
} from './geometry'
import Scene, { type Draw, type Mark } from './scene'

// A deck of slides. The front one flies to the back, and the agent's cursor
// lays out the next one stroke by stroke.

const HALF_WIDTH = 1.6
const HALF_HEIGHT = 0.9
const DECK_SIZE = 5
const STEP = 2.8
/** Where the cursor waits between slides. */
const IDLE: Vec2 = [1.28, -0.62]

const rect = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
  [x0, y0],
]

const layouts: Vec2[][][] = [
  // Title and a figure
  [
    [
      [-1.25, 0.3],
      [-0.1, 0.3],
    ],
    [
      [-1.25, 0.02],
      [-0.4, 0.02],
    ],
    [
      [-1.25, -0.4],
      [-0.75, -0.4],
    ],
    sample(40, (a) => [
      0.75 + Math.cos(a * TAU) * 0.46,
      Math.sin(a * TAU) * 0.46,
    ]),
    sample(20, (a) => [
      0.75 + Math.cos((a * TAU) / 4) * 0.24,
      Math.sin((a * TAU) / 4) * 0.24,
    ]),
  ],
  // Bar chart
  [
    [
      [-1.25, 0.58],
      [-0.5, 0.58],
    ],
    [
      [-1.25, -0.55],
      [1.25, -0.55],
    ],
    ...[0.3, 0.55, 0.42, 0.78, 1].map((height, i): Vec2[] => {
      const x = -1.1 + i * 0.48
      return [
        [x, -0.55],
        [x, -0.55 + height],
        [x + 0.28, -0.55 + height],
        [x + 0.28, -0.55],
      ]
    }),
  ],
  // Image next to text
  [
    rect(-1.25, -0.55, -0.05, 0.55),
    [
      [-1.25, -0.3],
      [-0.85, 0.12],
      [-0.6, -0.14],
      [-0.4, 0.04],
      [-0.05, -0.3],
    ],
    ...[0.4, 0.12, -0.16].map((y, i): Vec2[] => [
      [0.3, y],
      [1.25 - i * 0.22, y],
    ]),
  ],
  // Growth curve
  [
    [
      [-1.25, 0.58],
      [-1.25, -0.55],
      [1.25, -0.55],
    ],
    sample(40, (a) => [
      lerp(-1.25, 1.15, a),
      -0.38 + 0.85 * a ** 2.2 + Math.sin(a * 9) * 0.07,
    ]),
    [
      [-0.95, 0.58],
      [-0.2, 0.58],
    ],
  ],
]

/** Lines drawn so far and where the pen is, at a 0 → 1 progress. */
const write = (layout: Vec2[][], progress: number) => {
  // Moving between lines takes time as well, but less than drawing them
  const hops = [...layout, [IDLE]].map(
    (next, i) => distance(i ? layout[i - 1].at(-1)! : IDLE, next[0]) * 0.45,
  )
  const lengths = layout.map(lengthOf)
  const total = [...hops, ...lengths].reduce((sum, value) => sum + value, 0)

  let left = progress * total
  let pen = IDLE
  const drawn: Vec2[][] = []
  for (let i = 0; i < hops.length && left > 0; i++) {
    const target = layout[i]?.[0] ?? IDLE
    const hop = easeInOut(clamp(left / hops[i]))
    pen = [lerp(pen[0], target[0], hop), lerp(pen[1], target[1], hop)]
    left -= hops[i]
    if (left <= 0 || !layout[i]) break
    const stroke = trim(layout[i], 0, clamp(left / lengths[i]))
    drawn.push(stroke)
    pen = stroke.at(-1) ?? pen
    left -= lengths[i]
  }
  return { drawn, pen }
}

const PERIOD = STEP * layouts.length

const draw: Draw = (time, [lookX, lookY]) => {
  const step = Math.floor(time / STEP) % layouts.length
  const local = mod(time, STEP)
  const advance = phase(local, 0, 1.05)
  const writing = phase(local, 0.75, STEP - 0.15, (p) => p)
  const open = swell(time, PERIOD)

  const gap = lerp(0.36, 0.5, open)
  const project = camera({
    yaw: 0.58 + lookX * 0.16 + open * 0.05,
    pitch: 0.4 + lookY * 0.1,
    scale: 56,
    origin: [208, 138],
  })

  const slides = Array.from({ length: DECK_SIZE }, (_, i) => {
    const leaving = i === 0
    const depth = leaving ? advance * (DECK_SIZE - 1) : i - advance
    return {
      leaving,
      depth,
      lift: leaving ? Math.sin(advance * Math.PI) * 1.05 : 0,
    }
  }).sort((a, b) => b.depth - a.depth)

  const marks: Mark[] = []
  let cursor: Vec2 = IDLE
  for (const { leaving, depth, lift } of slides) {
    const place = ([x, y]: Vec2) => project([x, y + lift, -depth * gap])
    const ink = lerp(1, 0.28, clamp(depth / (DECK_SIZE - 1)))
    marks.push({
      d: line(
        rect(-HALF_WIDTH, -HALF_HEIGHT, HALF_WIDTH, HALF_HEIGHT).map(place),
        true,
      ),
      stroke: ink,
      fill: 0,
    })

    if (leaving) {
      const fade = 1 - phase(advance, 0.35, 0.9)
      if (fade > 0) {
        for (const stroke of layouts[step]) {
          marks.push({ d: line(stroke.map(place)), stroke: ink * fade })
        }
      }
    } else if (depth < 1) {
      const { drawn, pen } = write(
        layouts[(step + 1) % layouts.length],
        writing,
      )
      for (const stroke of drawn) {
        marks.push({ d: line(stroke.map(place)), stroke: 1 })
      }
      cursor = pen
    }
  }

  const [x, y] = project([...cursor, 0.02])
  const press = writing > 0 && writing < 1 ? 1 : 0
  if (press) marks.push({ d: circle([x, y], 5), stroke: 0.3, width: 1 })
  marks.push({
    d: line(
      [
        [0, 0],
        [4.2, 14.6],
        [7.1, 8.6],
        [13.4, 6.6],
      ].map(([dx, dy]) => [x + dx, y + dy]),
      true,
    ),
    stroke: 0,
    width: 1.5,
    fill: 1,
  })
  return marks
}

const OpenSlideScene = () => <Scene draw={draw} period={PERIOD} />

export default OpenSlideScene
