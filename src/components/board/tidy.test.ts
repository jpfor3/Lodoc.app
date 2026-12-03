import { describe, expect, it } from 'vitest'
import { tidyLayout } from './tidy'

describe('tidy up', () => {
  it('puts items in rows without overlaps, in reading order', () => {
    const boxes = tidyLayout([
      { id: 'b', frame: false, x: 500, y: 0, width: 100, height: 100 },
      { id: 'a', frame: false, x: 0, y: 10, width: 100, height: 100 },
      { id: 'c', frame: false, x: 0, y: 400, width: 100, height: 100 },
    ])
    const a = boxes.get('a')!
    const b = boxes.get('b')!
    expect(a.x).toBeLessThan(b.x)
    const all = [...boxes.values()]
    for (const p of all) for (const q of all) {
      if (p === q) continue
      const apart = p.x + p.width <= q.x || q.x + q.width <= p.x || p.y + p.height <= q.y || q.y + q.height <= p.y
      expect(apart).toBe(true)
    }
  })

  it('keeps items on their frame, which grows around them', () => {
    const boxes = tidyLayout([
      { id: 'f', frame: true, x: 0, y: 0, width: 500, height: 500 },
      { id: 'in', frame: false, x: 50, y: 100, width: 100, height: 100 },
    ])
    const f = boxes.get('f')!
    const inner = boxes.get('in')!
    expect(inner.x).toBeGreaterThanOrEqual(f.x)
    expect(inner.y).toBeGreaterThanOrEqual(f.y)
    expect(inner.x + inner.width).toBeLessThanOrEqual(f.x + f.width)
    expect(inner.y + inner.height).toBeLessThanOrEqual(f.y + f.height)
  })
})
