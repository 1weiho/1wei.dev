'use client'

import {
  camera,
  clamp,
  easeOut,
  lerp,
  line,
  phase,
  sample,
  swell,
  TAU,
  type Vec3,
} from './geometry'
import Scene, { type Draw, type Mark } from './scene'

// A small keyboard typing by itself. Every key lights up as it goes down and
// sends a ring of sound into the air.

const SCALE = 41
const TRAVEL = 0.3
const CAP = { height: 0.5, gap: 0.08, taper: 0.13 }
const CASE = { x: 2.72, z: 1.72, height: 0.45 }
const PERIOD = 6

/** Key widths, from the row at the back to the one with the space bar. */
const rows = [
  [1, 1, 1, 1, 1],
  [1.5, 1, 1, 1.5],
  [1.25, 2.5, 1.25],
]
const ENTER = 8

const keys = rows.flatMap((widths, row) =>
  widths.map((width, i) => ({
    x: widths.slice(0, i).reduce((sum, w) => sum + w, width / 2) - 2.5,
    z: row - 1,
    half: width / 2 - CAP.gap,
  })),
)

const strokes = [
  [0.25, 1],
  [0.5, 6],
  [0.72, 3],
  [0.98, 5],
  [1.35, 10],
  [1.75, 2],
  [1.98, 7],
  [2.2, 0],
  [2.45, 4],
  [2.68, 6],
  [3.05, 10],
  [3.45, 1],
  [3.7, 7],
  [3.92, 3],
  [4.4, ENTER],
].map(([time, key]) => ({ time, key }))

const draw: Draw = (time, [lookX, lookY]) => {
  const awake = swell(time, PERIOD)
  const project = camera({
    yaw: 0.46 + Math.sin((time / PERIOD) * TAU) * 0.07 * awake + lookX * 0.16,
    pitch: 0.76 + lookY * 0.1,
    scale: SCALE,
    origin: [180, 130],
  })

  const face = (points: Vec3[], stroke = 1, fill = 0): Mark => ({
    d: line(points.map(project), true),
    stroke,
    fill,
  })
  /** The three sides of a box that show, narrowing by `taper` at the top. */
  const box = (
    [x, z]: [number, number],
    [halfX, halfZ]: [number, number],
    [bottom, top]: [number, number],
    { taper = 0, light = 0, sides = 1 } = {},
  ) => {
    const corner = (sideX: number, sideZ: number, up: boolean): Vec3 => [
      x + sideX * (halfX - (up ? taper : 0)),
      up ? top : bottom,
      z + sideZ * (halfZ - (up ? taper : 0)),
    ]
    const side = (from: [number, number], to: [number, number]) =>
      face(
        [
          corner(...from, false),
          corner(...to, false),
          corner(...to, true),
          corner(...from, true),
        ],
        sides,
      )
    return [
      side([-1, -1], [-1, 1]),
      side([-1, 1], [1, 1]),
      face(
        [
          corner(-1, -1, true),
          corner(1, -1, true),
          corner(1, 1, true),
          corner(-1, 1, true),
        ],
        1,
        light,
      ),
    ]
  }

  // Back to front, and right to left as the camera looks from the left
  const caps = keys
    .map((key, i) => ({ ...key, i }))
    .sort((a, b) => a.z - b.z || b.x - a.x)
    .flatMap(({ x, z, half, i }) => {
      let press = 0
      let light = i === ENTER ? 1 : 0
      for (const { time: start, key } of strokes) {
        const age = time - start
        if (key !== i || age <= 0) continue
        press = Math.max(
          press,
          phase(age, 0, 0.07) * (1 - phase(age, 0.12, 0.3)),
        )
        light = Math.max(
          light,
          phase(age, 0, 0.05) * (1 - phase(age, 0.15, 0.8)),
        )
      }
      const drop = press * TRAVEL
      return box([x, z], [half, 0.5 - CAP.gap], [-drop, CAP.height - drop], {
        taper: CAP.taper,
        light,
        sides: 0.4,
      })
    })

  const rings = strokes.flatMap(({ time: start, key }): Mark[] => {
    const age = (time - start) / 0.95
    if (age <= 0 || age >= 1) return []
    const { x, z } = keys[key]
    const radius = lerp(0.2, 1.15, easeOut(age))
    const height = CAP.height + 0.9 * easeOut(age)
    return [
      {
        d: line(
          sample(36, (a) =>
            project([
              x + Math.cos(a * TAU) * radius,
              height,
              z + Math.sin(a * TAU) * radius,
            ]),
          ),
          true,
        ),
        stroke: 0.8 * clamp((1 - age) * 1.4),
        width: 1,
      },
    ]
  })

  return [
    ...box([0, 0], [CASE.x, CASE.z], [-CASE.height, 0]),
    ...caps,
    ...rings,
  ]
}

const KeytoneScene = () => <Scene draw={draw} period={PERIOD} />

export default KeytoneScene
