import { bounds, contains, type Point, type Rect } from './geometry'

/** An item's box, and whether it is a frame (frames carry what lies on them) */
export interface Item extends Rect {
  id: string
  frame?: boolean
}

/** New top-left corners, by item id */
export type Moves = Map<string, Point>

/**
 * Frames take along what lies on them: for each frame that moves, every item lying completely inside it (where it is
 * now) moves by the same amount, unless it already has a move of its own. Returns the moves with theirs added.
 */
export function carryAlong(items: Item[], moves: Moves): Moves {
  const out = new Map(moves)
  for (const frame of items) {
    const to = frame.frame ? moves.get(frame.id) : undefined
    if (!to) continue
    const dx = to.x - frame.x
    const dy = to.y - frame.y
    for (const item of items) {
      if (item.id === frame.id || out.has(item.id) || !contains(frame, item)) continue
      out.set(item.id, { x: item.x + dx, y: item.y + dy })
    }
  }
  return out
}

/** The selected items that aren't inside another selected frame: those move with their frame, not on their own */
export function topLevel(items: Item[]): Item[] {
  const frames = items.filter((i) => i.frame)
  return items.filter((i) => !frames.some((f) => f.id !== i.id && contains(f, i)))
}

export type Alignment = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'

/** Lines the items up along one side (or the middle) of the box around all of them */
export function align(items: Item[], how: Alignment): Moves {
  const b = bounds(items)
  const x = (i: Item) =>
    how === 'left' ? b.x : how === 'center' ? b.x + (b.width - i.width) / 2 : how === 'right' ? b.x + b.width - i.width : i.x
  const y = (i: Item) =>
    how === 'top' ? b.y : how === 'middle' ? b.y + (b.height - i.height) / 2 : how === 'bottom' ? b.y + b.height - i.height : i.y
  return new Map(items.map((i) => [i.id, { x: x(i), y: y(i) }]))
}

/**
 * Even gaps between the items along one axis: the first and the last stay where they are, the others are spaced
 * between them in their current order. Needs three or more.
 */
export function distribute(items: Item[], axis: 'x' | 'y'): Moves {
  if (items.length < 3) return new Map()
  const pos = (i: Item) => (axis === 'x' ? i.x : i.y)
  const size = (i: Item) => (axis === 'x' ? i.width : i.height)
  const sorted = [...items].sort((a, b) => pos(a) - pos(b) || pos(a) + size(a) - (pos(b) + size(b)))
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  const span = pos(last) + size(last) - pos(first)
  const gap = (span - sorted.reduce((sum, i) => sum + size(i), 0)) / (sorted.length - 1)
  const moves: Moves = new Map()
  let at = pos(first)
  for (const i of sorted) {
    moves.set(i.id, axis === 'x' ? { x: at, y: i.y } : { x: i.x, y: at })
    at += size(i) + gap
  }
  return moves
}

type Layered = { id: string; data: { type: string } }

const isFrame = (n: Layered) => n.data.type === 'frame'

/**
 * The given items on top of the others (array order is the z-order). Frames only change places among frames: they
 * always stay behind everything else.
 */
export function bringToFront<T extends Layered>(nodes: T[], ids: Set<string>): T[] {
  const toEnd = (list: T[]) => [...list.filter((n) => !ids.has(n.id)), ...list.filter((n) => ids.has(n.id))]
  return [...toEnd(nodes.filter(isFrame)), ...toEnd(nodes.filter((n) => !isFrame(n)))]
}

/** The given items behind the others (frames still behind everything) */
export function sendToBack<T extends Layered>(nodes: T[], ids: Set<string>): T[] {
  const toStart = (list: T[]) => [...list.filter((n) => ids.has(n.id)), ...list.filter((n) => !ids.has(n.id))]
  return [...toStart(nodes.filter(isFrame)), ...toStart(nodes.filter((n) => !isFrame(n)))]
}
