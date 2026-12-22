'use client'

import {
  circle,
  easeInOut,
  lerp,
  line,
  mod,
  phase,
  square,
  sample,
  TAU,
  type Vec2,
} from './geometry'
import Scene, { HEIGHT, WIDTH, type Draw, type Mark } from './scene'

// A vector logo mid-edit: its anchors and handles keep pulling the outline
// into the next mark, leaving onion-skin lines behind.

const ANCHORS = 8
const SIZE = 74
const STEP = 2

interface Anchor {
  point: Vec2
  handleIn: Vec2
  handleOut: Vec2
}

/**
 * Mark with fourfold symmetry. Each anchor is a radius plus a handle, given
 * along the tangent and the outward normal, mirrored on the other side.
 */
const radial = (
  even: [radius: number, tangent: number, normal: number],
  odd: [radius: number, tangent: number, normal: number],
): Anchor[] =>
  Array.from({ length: ANCHORS }, (_, i) => {
    const angle = (i / ANCHORS) * TAU
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const [radius, tangent, normal] = i % 2 ? odd : even
    const at = (along: number, out: number): Vec2 => [
      cos * (radius + out) - sin * along,
      sin * (radius + out) + cos * along,
    ]
    return {
      point: at(0, 0),
      handleIn: at(-tangent, normal),
      handleOut: at(tangent, normal),
    }
  })

/** Mark following a closed curve, with handles along its velocity. */
const curve = (fn: (angle: number) => Vec2): Anchor[] =>
  Array.from({ length: ANCHORS }, (_, i) => {
    const angle = (i / ANCHORS) * TAU
    const [x, y] = fn(angle)
    const [nextX, nextY] = fn(angle + 1e-4)
    const reach = TAU / ANCHORS / 3 / 1e-4
    const [dx, dy] = [(nextX - x) * reach, (nextY - y) * reach]
    return {
      point: [x, y],
      handleIn: [x - dx, y - dy],
      handleOut: [x + dx, y + dy],
    }
  })

const logos: Anchor[][] = [
  // Clover
  radial([1.12, 0.52, 0], [0.5, 0.02, 0.3]),
  // Sparkle
  radial([1.2, 0, -0.42], [0.42, 0.14, 0]),
  // Infinity
  curve((a) => [1.25 * Math.cos(a), 0.62 * Math.sin(2 * a)]),
  // Squircle
  radial([0.92, 0.5, 0], [1.12, 0.14, 0]),
]

const PERIOD = STEP * logos.length

const pose = (time: number): Anchor[] => {
  const wrapped = mod(time, PERIOD)
  const step = Math.floor(wrapped / STEP)
  const local = wrapped - step * STEP
  const from = logos[step]
  const to = logos[(step + 1) % logos.length]
  const turn = ((step + phase(local, 0, 1.5)) * TAU) / 4
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]

  return from.map((anchor, i) => {
    // Anchors leave one after another, so the change runs around the outline
    const amount = phase(local, i * 0.05, 1.15 + i * 0.05, easeInOut)
    const move = (key: keyof Anchor): Vec2 => {
      const x = lerp(anchor[key][0], to[i][key][0], amount)
      const y = lerp(anchor[key][1], to[i][key][1], amount)
      return [
        WIDTH / 2 + (x * cos - y * sin) * SIZE,
        HEIGHT / 2 + (x * sin + y * cos) * SIZE,
      ]
    }
    return {
      point: move('point'),
      handleIn: move('handleIn'),
      handleOut: move('handleOut'),
    }
  })
}

const outline = (anchors: Anchor[]) => {
  const pair = ([x, y]: Vec2) => `${x.toFixed(2)} ${y.toFixed(2)}`
  const segments = anchors.map(({ handleOut }, i) => {
    const next = anchors[(i + 1) % anchors.length]
    return `C${pair(handleOut)} ${pair(next.handleIn)} ${pair(next.point)}`
  })
  return `M${pair(anchors[0].point)}${segments.join('')}Z`
}

const [CX, CY] = [WIDTH / 2, HEIGHT / 2]
const guides: Mark[] = [
  circle([CX, CY], SIZE * 1.12),
  circle([CX, CY], SIZE * 0.5),
  square([CX, CY], SIZE * 1.12),
  ...[0, 1, 2, 3].map((i) => {
    const angle = (i / 8) * TAU
    const reach = SIZE * (i % 2 ? 1.12 * Math.SQRT2 : 1.36)
    return line(
      sample(1, (a) => [
        CX + Math.cos(angle) * lerp(-reach, reach, a),
        CY + Math.sin(angle) * lerp(-reach, reach, a),
      ]),
    )
  }),
].map((d) => ({ d, stroke: 0.11, width: 1 }))

const draw: Draw = (time) => {
  const anchors = pose(time)
  const active = Math.floor(time / STEP) * 2

  const trail = [7, 6, 5, 4, 3, 2, 1].map((i) => ({
    d: outline(pose(time - i * 0.055)),
    stroke: 0.42 - i * 0.045,
    width: 0.9,
  }))

  return [
    ...guides,
    ...trail,
    { d: outline(anchors), stroke: 1, width: 1.5 },
    ...anchors.flatMap(({ point, handleIn, handleOut }, i): Mark[] => [
      { d: line([handleIn, point, handleOut]), stroke: 0.45, width: 0.9 },
      { d: circle(handleIn, 1.9), stroke: 0.45, width: 0.9, fill: 0 },
      { d: circle(handleOut, 1.9), stroke: 0.45, width: 0.9, fill: 0 },
      {
        d: square(point, 2.8),
        stroke: 1,
        fill: i === active ? 1 : 0,
      },
    ]),
  ]
}

const SvglScene = () => <Scene draw={draw} period={PERIOD} />

export default SvglScene
