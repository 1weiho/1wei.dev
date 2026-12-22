export type Vec2 = [x: number, y: number]
/** `y` points up, `z` towards the viewer. */
export type Vec3 = [x: number, y: number, z: number]

export const TAU = Math.PI * 2

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value))

export const lerp = (from: number, to: number, amount: number) =>
  from + (to - from) * amount

export const mod = (value: number, divisor: number) =>
  ((value % divisor) + divisor) % divisor

type Ease = (progress: number) => number

export const linear: Ease = (p) => p
export const easeIn: Ease = (p) => p * p
export const easeOut: Ease = (p) => 1 - (1 - p) ** 3
export const easeInOut: Ease = (p) =>
  p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2
export const smooth: Ease = (p) => p * p * (3 - 2 * p)

/** Eased 0 → 1 progress of `time` between `start` and `end`. */
export const phase = (
  time: number,
  start: number,
  end: number,
  ease: Ease = easeInOut,
) => ease(clamp((time - start) / (end - start)))

/** 0 at both ends of a loop and 1 in between, so poses can open up and close. */
export const swell = (time: number, period: number, ramp = 1.2) =>
  phase(time, 0, ramp, smooth) *
  (1 - phase(time, period - ramp, period, smooth))

/** `count + 1` samples of `fn` over 0 → 1. */
export const sample = <T>(count: number, fn: (amount: number) => T): T[] =>
  Array.from({ length: count + 1 }, (_, i) => fn(i / count))

export const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((value, i) => value - b[i]))

const mix = <T extends number[]>(a: T, b: T, amount: number) =>
  a.map((value, i) => lerp(value, b[i], amount)) as T

export const lengthOf = (points: number[][]) =>
  points.reduce(
    (total, point, i) => (i ? total + distance(points[i - 1], point) : 0),
    0,
  )

/** The stretch of a polyline between two fractions of its length. */
export const trim = <T extends number[]>(
  points: T[],
  from: number,
  to: number,
): T[] => {
  if (to <= from) return []
  const total = lengthOf(points)
  const start = from * total
  const end = to * total
  const result: T[] = []
  let travelled = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const length = distance(a, b)
    const next = travelled + length
    if (length > 0 && next >= start && travelled <= end) {
      if (!result.length) {
        result.push(mix(a, b, clamp((start - travelled) / length)))
      }
      result.push(mix(a, b, clamp((end - travelled) / length)))
    }
    travelled = next
  }
  return result
}

/** SVG path data for a polyline. Extra components, such as depth, are ignored. */
export const line = (points: number[][], closed = false) =>
  points.length < 2
    ? ''
    : `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}${closed ? 'Z' : ''}`

export const circle = ([x, y]: number[], radius: number) => {
  const r = radius.toFixed(2)
  const across = (radius * 2).toFixed(2)
  const start = `M${(x - radius).toFixed(2)} ${y.toFixed(2)}`
  return `${start}a${r} ${r} 0 1 0 ${across} 0a${r} ${r} 0 1 0 -${across} 0Z`
}

/** Outline of a square around its center. */
export const square = ([x, y]: Vec2, half: number) =>
  line(
    [
      [x - half, y - half],
      [x + half, y - half],
      [x + half, y + half],
      [x - half, y + half],
    ],
    true,
  )

/** Orthographic camera. Projects to `[x, y, depth]`; larger depth is closer. */
export const camera = ({
  yaw,
  pitch,
  scale,
  origin: [originX, originY],
}: {
  yaw: number
  pitch: number
  scale: number
  origin: Vec2
}) => {
  const [sinYaw, cosYaw] = [Math.sin(yaw), Math.cos(yaw)]
  const [sinPitch, cosPitch] = [Math.sin(pitch), Math.cos(pitch)]
  return ([x, y, z]: Vec3): Vec3 => {
    const right = x * cosYaw + z * sinYaw
    const forward = z * cosYaw - x * sinYaw
    return [
      originX + right * scale,
      originY - (y * cosPitch - forward * sinPitch) * scale,
      y * sinPitch + forward * cosPitch,
    ]
  }
}
