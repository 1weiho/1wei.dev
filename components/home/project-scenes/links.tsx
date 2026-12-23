'use client'

import {
  camera,
  line,
  mod,
  phase,
  swell,
  TAU,
  type Vec2,
  type Vec3,
} from './geometry'
import Scene, { type Draw, type Mark } from './scene'

// Links as a chain: a twist runs through it from one end to the other while it
// goes slack and pulls tight again.

const PERIOD = 6
const COUNT = 3
const SCALE = 50
/** A link follows a stadium shape: two straight sides and two half circles. */
const STRAIGHT = 0.52
const BEND = 0.52
const TUBE = 0.17
/** Distance between links that pull on each other. */
const PITCH = 2 * (STRAIGHT + BEND - TUBE)
const SLOPE = 0.4

const POINTS = 96
/** Points per piece. Pieces are sorted by depth to weave the links. */
const PIECE = 6
/** Share of the points that goes to the bends. */
const BEND_SHARE = 0.72

const ring = Array.from({ length: POINTS }, (_, i): Vec2 => {
  const side = i < POINTS / 2 ? 1 : -1
  const p = mod(i / (POINTS / 2), 1)
  if (p >= BEND_SHARE) {
    const along = (p - BEND_SHARE) / (1 - BEND_SHARE)
    return [side * STRAIGHT * (1 - 2 * along), side * BEND]
  }
  // Denser towards the tip, which stays round when a link is seen edge-on
  const u = (p / BEND_SHARE) * 2 - 1
  const angle = (u * Math.abs(u) * Math.PI) / 2
  return [
    side * (STRAIGHT + Math.cos(angle) * BEND),
    side * Math.sin(angle) * BEND,
  ]
})

const draw: Draw = (time, [lookX, lookY]) => {
  const awake = swell(time, PERIOD)
  const project = camera({
    yaw: 0.42 + lookX * 0.2,
    pitch: 0.3 + lookY * 0.16,
    scale: SCALE,
    origin: [180, 120],
  })
  const cycle = (time / PERIOD) * TAU
  const pitch = PITCH - 0.085 * (1 - Math.cos(cycle * 3)) * awake

  const pieces = Array.from({ length: COUNT }, (_, link) => {
    // Neighbors sit a quarter turn apart, and half a turn looks the same again
    const delay = link * 0.2
    const twist =
      phase(time, 0.1 + delay, 2.6 + delay) +
      phase(time, 2.9 + delay, 5.4 + delay)
    const roll = 0.36 + (link * TAU) / 4 + (twist * TAU) / 2
    const lift = Math.sin(cycle * 2 - link * 1.1) * 0.1 * awake

    const points = ring.map(([along, out]): Vec3 => {
      const x = along + (link - (COUNT - 1) / 2) * pitch
      const y = out * Math.cos(roll) + lift
      return project([
        x * Math.cos(SLOPE) - y * Math.sin(SLOPE),
        x * Math.sin(SLOPE) + y * Math.cos(SLOPE),
        out * Math.sin(roll),
      ])
    })
    // Both sides of the tube, seen from the camera
    const edges = points.map(([x, y], i): [Vec2, Vec2] => {
      const before = points[mod(i - 1, POINTS)]
      const after = points[mod(i + 1, POINTS)]
      const [dx, dy] = [after[0] - before[0], after[1] - before[1]]
      const reach = (TUBE * SCALE) / (Math.hypot(dx, dy) || 1)
      return [
        [x - dy * reach, y + dx * reach],
        [x + dy * reach, y - dx * reach],
      ]
    })

    return Array.from({ length: POINTS / PIECE }, (_, piece) => {
      // One point longer on both ends, so no seams show between pieces
      const indexes = Array.from({ length: PIECE + 3 }, (_, i) =>
        mod(piece * PIECE + i - 1, POINTS),
      )
      const left = indexes.map((i) => edges[i][0])
      const right = indexes.map((i) => edges[i][1])
      const depth = indexes.reduce((sum, i) => sum + points[i][2], 0)
      const marks: Mark[] = [
        { d: line([...left, ...[...right].reverse()], true), fill: 0 },
        { d: line(left) + line(right), stroke: 1 },
      ]
      return { depth, marks }
    })
  }).flat()

  return pieces.sort((a, b) => a.depth - b.depth).flatMap(({ marks }) => marks)
}

const LinksScene = () => <Scene draw={draw} period={PERIOD} />

export default LinksScene
