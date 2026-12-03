// Plain geometry for the board: boxes, where arrows leave them, straight and curved arrows. No React, no React Flow,
// so the board's thumbnail (BoardMapView) and the unit tests can use it too.

export interface Point {
  x: number
  y: number
}

/** A box in canvas coordinates */
export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export const center = (r: Rect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })

/** The smallest box around all of them (empty list: a zero box at 0,0) */
export function bounds(rects: Rect[]): Rect {
  if (!rects.length) return { x: 0, y: 0, width: 0, height: 0 }
  const left = Math.min(...rects.map((r) => r.x))
  const top = Math.min(...rects.map((r) => r.y))
  const right = Math.max(...rects.map((r) => r.x + r.width))
  const bottom = Math.max(...rects.map((r) => r.y + r.height))
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/** Whether `inner` lies completely inside `outer` */
export const contains = (outer: Rect, inner: Rect) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height

/** Space between an arrow's ends and the items it connects */
export const ARROW_GAP = 6
/** Length of an arrowhead */
export const ARROW_HEAD = 9

/** Where the line from the middle of `box` toward `toward` leaves the box, plus the gap */
export function borderPoint(box: Rect, toward: Point, gap = ARROW_GAP): Point {
  const c = center(box)
  const dx = toward.x - c.x
  const dy = toward.y - c.y
  if (!dx && !dy) return c
  const scale = Math.min(box.width / 2 / Math.abs(dx), box.height / 2 / Math.abs(dy)) + gap / Math.hypot(dx, dy)
  return { x: c.x + dx * scale, y: c.y + dy * scale }
}

export interface ArrowPath {
  /** The line, from the start up to the base of the head (so its end doesn't poke through the tip) */
  line: string
  /** The head, a filled triangle */
  head: string
  start: Point
  end: Point
  /** Where the label sits: on the line, halfway */
  label: Point
}

/** The triangle of a head pointing along `angle` with its tip at `end`, and the point where the line stops */
function arrowHead(end: Point, angle: number, size = ARROW_HEAD) {
  const base = { x: end.x - Math.cos(angle) * size, y: end.y - Math.sin(angle) * size }
  const side = (sign: number) => {
    const a = angle + (sign * Math.PI) / 2
    return `${base.x + Math.cos(a) * (size / 2)},${base.y + Math.sin(a) * (size / 2)}`
  }
  return { base, head: `M ${end.x},${end.y} L ${side(1)} L ${side(-1)} Z` }
}

/**
 * A straight arrow between the edges of two boxes, attached wherever the line between their middles leaves them (so
 * it never takes a detour when items move).
 */
export function straightArrow(from: Rect, to: Rect, size = ARROW_HEAD): ArrowPath {
  const start = borderPoint(from, center(to))
  const end = borderPoint(to, center(from))
  const { base, head } = arrowHead(end, Math.atan2(end.y - start.y, end.x - start.x), size)
  return { line: `M ${start.x},${start.y} L ${base.x},${base.y}`, head, start, end, label: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 } }
}

/**
 * The bend of a curved arrow: a point beside the middle of the line between `a` and `b`, always to the same side
 * (left, going from a to b, so a reversed arrow bends the other way), further out the longer the line is.
 */
export function curveControl(a: Point, b: Point): Point {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.hypot(dx, dy)
  if (!length) return a
  const offset = Math.min(120, Math.max(24, length * 0.2))
  return { x: (a.x + b.x) / 2 + (dy / length) * offset, y: (a.y + b.y) / 2 - (dx / length) * offset }
}

/** A point on the quadratic curve from `p0` over `c` to `p1` */
export const onCurve = (p0: Point, c: Point, p1: Point, t: number): Point => ({
  x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * c.x + t ** 2 * p1.x,
  y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * c.y + t ** 2 * p1.y,
})

/** A gently bent arrow between two boxes: it leaves and enters them toward the bend, and its head follows the curve */
export function curvedArrow(from: Rect, to: Rect, size = ARROW_HEAD): ArrowPath {
  const control = curveControl(center(from), center(to))
  const start = borderPoint(from, control)
  const end = borderPoint(to, control)
  const { base, head } = arrowHead(end, Math.atan2(end.y - control.y, end.x - control.x), size)
  return { line: `M ${start.x},${start.y} Q ${control.x},${control.y} ${base.x},${base.y}`, head, start, end, label: onCurve(start, control, end, 0.5) }
}

/**
 * A slight tilt for a piece of paper on the board (a Polaroid, a sticky note in Friendly), always the same for the same
 * item: 0.6° to 2.1° either way
 */
export function tiltOf(id: string) {
  const t = (([...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 1000) / 1000) * 3 - 1.5
  return `${(t < 0 ? t - 0.6 : t + 0.6).toFixed(2)}deg`
}
