'use client'

import {
  camera,
  lerp,
  line,
  phase,
  sample,
  swell,
  TAU,
  type Vec2,
  type Vec3,
} from './geometry'
import Scene, { type Draw, type Mark } from './scene'

// Unfurling a link, literally: a roll of paper opens into the preview card.

const LENGTH = 3.3
const HEIGHT = 2.1
/** Gap between two turns of the roll. */
const PITCH = 0.12
const SAMPLES = 64
const PERIOD = 7.5

const IMAGE = { left: 0.18, right: 3.12, bottom: 0.62, top: 1.92 }

const mountains: Vec2[] = [
  [IMAGE.left, 0.92],
  [0.85, 1.36],
  [1.3, 1.02],
  [1.95, 1.62],
  [2.55, 1.08],
  [2.8, 1.24],
  [IMAGE.right, 0.98],
]

/** The part of a drawing that lies on the flat, already unrolled paper. */
const cut = (points: Vec2[], end: number) => {
  const result: Vec2[] = []
  for (const [i, point] of points.entries()) {
    if (point[0] <= end) {
      result.push(point)
      continue
    }
    const previous = points[i - 1]
    if (previous && previous[0] < end) {
      const amount = (end - previous[0]) / (point[0] - previous[0])
      result.push([end, lerp(previous[1], point[1], amount)])
    }
    break
  }
  return result
}

const draw: Draw = (time, [lookX, lookY]) => {
  const unrolled =
    LENGTH *
    (0.56 +
      0.44 * phase(time, 0, 1.7) -
      0.95 * phase(time, 3.5, 5.1) +
      0.51 * phase(time, 5.4, PERIOD))
  const open = swell(time, PERIOD)
  const day = phase(time, 1, 3.2) - phase(time, 3.4, 4.8)

  const rest = LENGTH - unrolled
  const core = Math.min(0.13, rest * 0.4)
  const radiusAt = (s: number) =>
    Math.sqrt(core ** 2 + ((LENGTH - s) * PITCH) / Math.PI)
  const outer = radiusAt(unrolled)

  const project = camera({
    yaw: -0.5 + lookX * 0.18 + open * 0.08,
    pitch: 0.42 + lookY * 0.1,
    scale: 68,
    origin: [180, 120],
  })
  // Keep the sheet centered while it grows
  const middle = (unrolled + outer) / 2
  const place = (x: number, y: number, z = 0): Vec3 =>
    project([x - middle, y - HEIGHT / 2, z])

  const flat = ([s, y]: Vec2) => place(s, y)
  const drawn = (points: Vec2[], mark: Omit<Mark, 'd'>): Mark => ({
    d: line(cut(points, unrolled).map(flat)),
    ...mark,
  })

  // The sun crosses the sky, passing behind the peak on its way
  const sun = sample(40, (a): Vec2 => [
    Math.min(unrolled, lerp(1.32, 2.62, day) + Math.cos(a * TAU) * 0.17),
    1.5 + Math.sin(day * Math.PI) * 0.2 + Math.sin(a * TAU) * 0.17,
  ])
  const ground = cut(mountains, unrolled)

  const marks: Mark[] = [
    {
      d: line(
        [
          [0, 0],
          [unrolled, 0],
          [unrolled, HEIGHT],
          [0, HEIGHT],
        ].map(([s, y]) => place(s, y)),
        true,
      ),
      fill: 0,
    },
    {
      d: line(
        [
          [unrolled, 0],
          [0, 0],
          [0, HEIGHT],
          [unrolled, HEIGHT],
        ].map(([s, y]) => place(s, y)),
      ),
      stroke: 1,
    },
  ]
  if (ground.length > 1) {
    marks.push(
      { d: line(sun.map(flat), true), fill: 1 },
      {
        d: line(
          [
            ...ground,
            [ground.at(-1)![0], IMAGE.bottom] as Vec2,
            [IMAGE.left, IMAGE.bottom] as Vec2,
          ].map(flat),
          true,
        ),
        fill: 0,
      },
      drawn(mountains, { stroke: 1 }),
      {
        ...drawn(
          [
            [IMAGE.left, IMAGE.top],
            [IMAGE.right, IMAGE.top],
          ],
          {},
        ),
        stroke: 0.5,
      },
      {
        ...drawn(
          [
            [IMAGE.left, IMAGE.bottom],
            [IMAGE.right, IMAGE.bottom],
          ],
          {},
        ),
        stroke: 0.5,
      },
      ...[IMAGE.left, IMAGE.right]
        .filter((s) => s <= unrolled)
        .map((s) => ({
          d: line([place(s, IMAGE.bottom), place(s, IMAGE.top)]),
          stroke: 0.5,
        })),
    )
  }
  marks.push(
    drawn(
      [
        [0.18, 0.41],
        [1.7, 0.41],
      ],
      { stroke: 1, width: 1.6 },
    ),
    drawn(
      [
        [0.18, 0.2],
        [2.5, 0.2],
      ],
      { stroke: 0.4 },
    ),
  )

  // The rolled part is an upright spiral, painted back to front
  if (rest > 0.01) {
    const spiral = sample(SAMPLES, (a): Vec2 => {
      const radius = radiusAt(lerp(unrolled, LENGTH, a))
      const angle = (TAU * (outer - radius)) / PITCH
      return [
        unrolled + Math.sin(angle) * radius,
        outer - Math.cos(angle) * radius,
      ]
    })
    const bottom = spiral.map(([x, z]) => place(x, 0, z))
    const top = spiral.map(([x, z]) => place(x, HEIGHT, z))
    const facing = (i: number) => bottom[i + 1][0] > bottom[i][0]

    // Split it wherever the paper turns away from the viewer
    const folds = [0]
    for (let i = 1; i < SAMPLES; i++) {
      if (facing(i) !== facing(i - 1)) folds.push(i)
    }
    const sheets = folds.map((start, i) => {
      const end = (folds[i + 1] ?? SAMPLES) + 1
      const edge = bottom.slice(start, end)
      const depth = edge.reduce((sum, [, , z]) => sum + z, 0) / edge.length
      return { start, edge, end, depth }
    })
    for (const { start, end, edge } of sheets.sort(
      (a, b) => a.depth - b.depth,
    )) {
      const outline = line([...edge, ...top.slice(start, end).reverse()], true)
      // The first sheet continues the flat paper, so it has no edge there
      const joined = `${line([...edge].reverse())}${line([bottom[end - 1], top[end - 1]])}${line(top.slice(start, end))}`
      marks.push({ d: outline, fill: 0 })
      marks.push({ d: start ? outline : joined, stroke: 1 })
    }
  } else {
    marks.push({
      d: line([place(unrolled, 0), place(unrolled, HEIGHT)]),
      stroke: 1,
    })
  }
  return marks
}

const OpenGraphScene = () => <Scene draw={draw} period={PERIOD} />

export default OpenGraphScene
