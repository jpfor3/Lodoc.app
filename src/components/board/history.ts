import type { BoardEdge, BoardNode, NoteCardView } from '@/db/schema'

/** A board's content at one moment: what undo puts back. Selection and the view are not part of it. */
export interface Snapshot {
  nodes: BoardNode[]
  edges: BoardEdge[]
  noteView?: NoteCardView
}

interface Entry {
  snapshot: Snapshot
  /** Changes with the same key in quick succession (arrow-key nudges, colour clicks) become one step */
  merge?: string
  at: number
}

export interface History {
  past: Entry[]
  future: Snapshot[]
}

export const EMPTY_HISTORY: History = { past: [], future: [] }
/** Steps kept per board */
export const HISTORY_LIMIT = 100
/** How close together merged changes must be to count as one step */
export const MERGE_WINDOW = 1500

export const sameSnapshot = (a: Snapshot, b: Snapshot) => JSON.stringify(a) === JSON.stringify(b)

/**
 * A change is about to replace `before`: remember it, and forget what could be redone. A change with the same merge
 * key as the last step, soon after it, extends that step instead (its older "before" is what undo goes back to).
 */
export function record(history: History, before: Snapshot, { merge, now = Date.now() }: { merge?: string; now?: number } = {}): History {
  const last = history.past.at(-1)
  if (merge && last?.merge === merge && now - last.at < MERGE_WINDOW) {
    return { past: [...history.past.slice(0, -1), { ...last, at: now }], future: [] }
  }
  return { past: [...history.past, { snapshot: before, merge, at: now }].slice(-HISTORY_LIMIT), future: [] }
}

/** One step back from `current`: the state to show, and the history after it (null when there is nothing to undo) */
export function undo(history: History, current: Snapshot): { history: History; snapshot: Snapshot } | null {
  const last = history.past.at(-1)
  if (!last) return null
  return { snapshot: last.snapshot, history: { past: history.past.slice(0, -1), future: [...history.future, current] } }
}

/** One step forward again (null when there is nothing to redo) */
export function redo(history: History, current: Snapshot): { history: History; snapshot: Snapshot } | null {
  const next = history.future.at(-1)
  if (!next) return null
  return {
    snapshot: next,
    history: { past: [...history.past, { snapshot: current, at: 0 }].slice(-HISTORY_LIMIT), future: history.future.slice(0, -1) },
  }
}

/** The items that differ between two states (added, changed or, from `a`'s side, still there): what an undo selects */
export function changedIds(a: Snapshot, b: Snapshot): string[] {
  const before = new Map(a.nodes.map((n) => [n.id, JSON.stringify(n)]))
  return b.nodes.filter((n) => before.get(n.id) !== JSON.stringify(n)).map((n) => n.id)
}

/** How many items a step touches (added, removed or changed), for what screen readers hear ("Undone, 3 items") */
export function affectedCount(from: Snapshot, to: Snapshot): number {
  const toIds = new Set(to.nodes.map((n) => n.id))
  return changedIds(from, to).length + from.nodes.filter((n) => !toIds.has(n.id)).length
}
