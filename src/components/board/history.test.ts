import { describe, expect, it } from 'vitest'
import type { BoardNode } from '@/db/schema'
import { EMPTY_HISTORY, HISTORY_LIMIT, MERGE_WINDOW, affectedCount, changedIds, record, redo, sameSnapshot, undo, type Snapshot } from './history'

const text = (id: string, x = 0): BoardNode => ({ id, type: 'text', text: id, size: 'm', x, y: 0, width: 100, height: 40 })
const snap = (...nodes: BoardNode[]): Snapshot => ({ nodes, edges: [], noteView: 'full' })

describe('history', () => {
  it('undoes and redoes a step', () => {
    const a = snap(text('a'))
    const b = snap(text('a', 50))
    const h = record(EMPTY_HISTORY, a)
    const back = undo(h, b)!
    expect(back.snapshot).toEqual(a)
    const forward = redo(back.history, back.snapshot)!
    expect(forward.snapshot).toEqual(b)
    expect(undo(forward.history, b)!.snapshot).toEqual(a)
  })

  it('has nothing to undo or redo at first', () => {
    expect(undo(EMPTY_HISTORY, snap())).toBeNull()
    expect(redo(EMPTY_HISTORY, snap())).toBeNull()
  })

  it('forgets what could be redone once something new happens', () => {
    const h = record(EMPTY_HISTORY, snap(text('a')))
    const back = undo(h, snap(text('a', 10)))!
    expect(back.history.future).toHaveLength(1)
    expect(record(back.history, back.snapshot).future).toHaveLength(0)
  })

  it('merges quick changes with the same key into one step, keeping the oldest state', () => {
    const first = snap(text('a', 0))
    let h = record(EMPTY_HISTORY, first, { merge: 'nudge', now: 1000 })
    h = record(h, snap(text('a', 5)), { merge: 'nudge', now: 1200 })
    h = record(h, snap(text('a', 10)), { merge: 'nudge', now: 1400 })
    expect(h.past).toHaveLength(1)
    expect(undo(h, snap(text('a', 15)))!.snapshot).toEqual(first)
  })

  it('does not merge after a pause or with another key', () => {
    let h = record(EMPTY_HISTORY, snap(text('a', 0)), { merge: 'nudge', now: 0 })
    h = record(h, snap(text('a', 5)), { merge: 'nudge', now: MERGE_WINDOW + 1 })
    h = record(h, snap(text('a', 10)), { merge: 'color', now: MERGE_WINDOW + 2 })
    h = record(h, snap(text('a', 15)), { now: MERGE_WINDOW + 3 })
    expect(h.past).toHaveLength(4)
  })

  it('keeps at most the limit of steps', () => {
    let h = EMPTY_HISTORY
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) h = record(h, snap(text('a', i)))
    expect(h.past).toHaveLength(HISTORY_LIMIT)
    expect(h.past[0].snapshot.nodes[0].x).toBe(20)
  })

  it('compares states and tells what changed', () => {
    const a = snap(text('a'), text('b'))
    const b = snap(text('a', 30), text('c'))
    expect(sameSnapshot(a, snap(text('a'), text('b')))).toBe(true)
    expect(sameSnapshot(a, b)).toBe(false)
    expect(changedIds(a, b)).toEqual(['a', 'c'])
    expect(affectedCount(a, b)).toBe(3)
  })
})
