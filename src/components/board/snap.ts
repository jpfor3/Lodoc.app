import { contains, type Rect } from './geometry'

/** A guide line shown while something snaps: vertical (`axis: 'x'`, at an x) or horizontal (at a y), from…to along it */
export interface Guide {
  axis: 'x' | 'y'
  at: number
  from: number
  to: number
}

export interface Snap {
  dx: number
  dy: number
  guides: Guide[]
}

const NO_SNAP: Snap = { dx: 0, dy: 0, guides: [] }

/** Left, middle and right (or top, middle and bottom) of a box */
const lines = (r: Rect, axis: 'x' | 'y') =>
  axis === 'x' ? [r.x, r.x + r.width / 2, r.x + r.width] : [r.y, r.y + r.height / 2, r.y + r.height]

/** The smallest move along one axis that lines an edge or the middle of `moving` up with one of a target's */
function nearest(moving: Rect, targets: Rect[], axis: 'x' | 'y', threshold: number): number | null {
  let best: number | null = null
  const own = lines(moving, axis)
  for (const t of targets) {
    for (const line of lines(t, axis)) {
      for (const m of own) {
        const d = line - m
        if (Math.abs(d) <= threshold && (best === null || Math.abs(d) < Math.abs(best))) best = d
      }
    }
  }
  return best
}

/** Where the snapped box lines up with targets: one guide per line, spanning the box and everything on that line */
function guidesFor(moving: Rect, targets: Rect[], axis: 'x' | 'y'): Guide[] {
  const across = axis === 'x' ? ([(r: Rect) => r.y, (r: Rect) => r.y + r.height] as const) : ([(r: Rect) => r.x, (r: Rect) => r.x + r.width] as const)
  const found = new Map<number, Guide>()
  for (const m of lines(moving, axis)) {
    for (const t of targets) {
      if (!lines(t, axis).some((line) => Math.abs(line - m) < 0.5)) continue
      const key = Math.round(m * 2) / 2
      const g = found.get(key) ?? { axis, at: m, from: across[0](moving), to: across[1](moving) }
      found.set(key, { ...g, from: Math.min(g.from, across[0](t)), to: Math.max(g.to, across[1](t)) })
    }
  }
  return [...found.values()]
}

/**
 * Snapping while dragging: how far to move `moving` so one of its edges or its middle lines up with an edge or the
 * middle of another item, on each axis separately, within `threshold` (canvas units). Applying the result again
 * changes nothing, so it can be worked out from the raw drag position every time.
 */
export function snapRect(moving: Rect, targets: Rect[], threshold: number): Snap {
  if (!targets.length) return NO_SNAP
  const dx = nearest(moving, targets, 'x', threshold) ?? 0
  const dy = nearest(moving, targets, 'y', threshold) ?? 0
  const snapped = { ...moving, x: moving.x + dx, y: moving.y + dy }
  return { dx, dy, guides: [...guidesFor(snapped, targets, 'x'), ...guidesFor(snapped, targets, 'y')] }
}

/** The frame something is being dragged into: the smallest that holds the whole box (null if none does) */
export function dropFrame<T extends Rect & { id: string }>(moving: Rect, frames: T[]): T | null {
  let best: T | null = null
  for (const f of frames) {
    if (contains(f, moving) && (!best || f.width * f.height < best.width * best.height)) best = f
  }
  return best
}
