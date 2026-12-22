'use client'

import {
  circle,
  clamp,
  distance,
  lerp,
  line,
  mod,
  phase,
  square,
  TAU,
  trim,
  type Vec2,
} from './geometry'
import Scene, { type Draw, type Mark } from './scene'

// A magnifier scanning the route tree of an app. The glass really bends the
// lines under it, and every route it stops at gets traced from the root.

const RADIUS = 46
const ZOOM = 2
const STEP = 1.9

interface Route {
  at: Vec2
  children?: Route[]
}

const leaves = (x: number, ys: number[]): Route[] =>
  ys.map((y) => ({ at: [x, y] }))

const tree: Route = {
  at: [34, 120],
  children: [
    {
      at: [104, 60],
      children: [
        { at: [176, 40], children: leaves(258, [30, 50]) },
        { at: [176, 80], children: leaves(258, [70, 90]) },
      ],
    },
    { at: [104, 120], children: leaves(176, [110, 130]) },
    {
      at: [104, 180],
      children: [
        { at: [176, 160], children: leaves(258, [150, 170]) },
        { at: [176, 200], children: leaves(258, [190, 210]) },
      ],
    },
  ],
}

/** Elbow connector with rounded corners, dense enough to be bent. */
const connect = ([x0, y0]: Vec2, [x1, y1]: Vec2): Vec2[] => {
  const middle = lerp(x0, x1, 0.5)
  const side = Math.sign(y1 - y0)
  const corner = Math.min(9, Math.abs(y1 - y0) / 2)
  const arc = (cx: number, cy: number, start: number, end: number): Vec2[] =>
    Array.from({ length: 9 }, (_, i) => {
      const angle = lerp(start, end, i / 8)
      return [
        cx + Math.sin(angle) * corner,
        cy - Math.cos(angle) * corner * side,
      ]
    })
  const path: Vec2[] = side
    ? [
        [x0, y0],
        ...arc(middle - corner, y0 + corner * side, 0, TAU / 4),
        ...arc(middle + corner, y1 - corner * side, -TAU / 4, -TAU / 2),
        [x1, y1],
      ]
    : [
        [x0, y0],
        [x1, y1],
      ]
  return path.flatMap((point, i): Vec2[] => {
    const next = path[i + 1]
    if (!next) return [point]
    const parts = Math.max(1, Math.ceil(distance(point, next) / 2.5))
    return Array.from({ length: parts }, (_, j) => [
      lerp(point[0], next[0], j / parts),
      lerp(point[1], next[1], j / parts),
    ])
  })
}

const edges: Vec2[][] = []
const nodes: { at: Vec2; leaf: boolean; route: Vec2[] }[] = []
const visit = ({ at, children }: Route, route: Vec2[]) => {
  nodes.push({ at, leaf: !children, route })
  for (const child of children ?? []) {
    const edge = connect(at, child.at)
    edges.push(edge)
    visit(child, [...route, ...edge])
  }
}
visit(tree, [])

const stops = [
  [258, 70],
  [176, 130],
  [258, 190],
  [258, 150],
].map(([x, y]) => nodes.find(({ at }) => at[0] === x && at[1] === y)!)

const PERIOD = STEP * stops.length

const draw: Draw = (time, [lookX, lookY]) => {
  const step = Math.floor(time / STEP) % stops.length
  const local = mod(time, STEP)
  const from = stops[step]
  const to = stops[(step + 1) % stops.length]
  const travel = phase(local, 0.1, 1)
  // Swing out on the way instead of moving in a straight line
  const swing = Math.sin(travel * Math.PI) * 20
  const center: Vec2 = [
    lerp(from.at[0], to.at[0], travel) - 6 - swing + lookX * 5,
    lerp(from.at[1], to.at[1], travel) + lookY * 5,
  ]

  const bend = (point: Vec2): Vec2 => {
    const reach = distance(point, center) / RADIUS
    if (reach >= 1 || reach === 0) return point
    const scale = (1 - (1 - reach) ** ZOOM) / reach
    return [
      center[0] + (point[0] - center[0]) * scale,
      center[1] + (point[1] - center[1]) * scale,
    ]
  }
  const zoomAt = (point: Vec2) => {
    const reach = distance(point, center) / RADIUS
    return reach >= 1 ? 1 : Math.max(1, ZOOM * (1 - reach) ** (ZOOM - 1))
  }

  const marks: Mark[] = edges.map((edge) => ({
    d: line(edge.map(bend)),
    stroke: 0.24,
  }))

  // Darken the parts of the tree seen through the glass
  for (const edge of edges) {
    const inside = edge.filter((point) => distance(point, center) < RADIUS)
    if (inside.length > 1) {
      marks.push({ d: line(inside.map(bend)), stroke: 0.5 })
    }
  }

  // The old trace runs out at its end while the new one leaves the root
  const erase = phase(local, 0, 0.7)
  const trace = phase(local, 0.75, 1.55)
  marks.push(
    { d: line(trim(from.route, erase, 1).map(bend)), stroke: 1, width: 1.6 },
    { d: line(trim(to.route, 0, trace).map(bend)), stroke: 1, width: 1.6 },
  )

  for (const node of nodes) {
    const zoom = zoomAt(node.at)
    const at = bend(node.at)
    const found = Math.max(
      node === from ? 1 - phase(local, 0.45, 0.75) : 0,
      node === to ? phase(local, 1.45, 1.7) : 0,
    )
    marks.push({
      d: node.leaf ? square(at, 2.7 * zoom) : circle(at, 2.7 * zoom),
      stroke: Math.max(0.36, clamp((zoom - 1) * 2), found),
      fill: found,
    })
  }

  const spoke = (angle: number, reach: number): Vec2 => [
    center[0] + Math.cos(angle) * reach,
    center[1] + Math.sin(angle) * reach,
  ]
  const tilt = TAU / 11 + (travel - Math.round(travel)) * 0.12
  const half = 3.4
  const side = (sign: number, reach: number): Vec2 => {
    const [x, y] = spoke(tilt, reach)
    return [x - Math.sin(tilt) * half * sign, y + Math.cos(tilt) * half * sign]
  }
  const shine = (start: number, end: number): Mark => ({
    d: line(
      Array.from({ length: 13 }, (_, i) =>
        spoke(lerp(start, end, i / 12), RADIUS - 6),
      ),
    ),
    stroke: 0.4,
    width: 1,
  })
  return [
    ...marks,
    { d: line([spoke(tilt, RADIUS + 3), spoke(tilt, RADIUS + 9)]), stroke: 1 },
    {
      d: line(
        [
          side(1, RADIUS + 9),
          side(-1, RADIUS + 9),
          side(-1, RADIUS + 38),
          side(1, RADIUS + 38),
        ],
        true,
      ),
      stroke: 1,
      fill: 0,
    },
    { d: circle(center, RADIUS), stroke: 1, width: 1.5 },
    { d: circle(center, RADIUS + 3), stroke: 1, width: 1 },
    shine(TAU * 0.56, TAU * 0.66),
    shine(TAU * 0.68, TAU * 0.7),
  ]
}

const NextLensScene = () => <Scene draw={draw} period={PERIOD} />

export default NextLensScene
