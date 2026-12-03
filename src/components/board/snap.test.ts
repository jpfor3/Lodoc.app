import { describe, expect, it } from 'vitest'
import { dropFrame, snapRect } from './snap'

const target = { x: 100, y: 100, width: 100, height: 100 }

describe('snapping', () => {
  it('lines an edge up with a nearby edge', () => {
    const s = snapRect({ x: 104, y: 300, width: 30, height: 50 }, [target], 6)
    expect(s.dx).toBe(-4)
    expect(s.dy).toBe(0)
    expect(s.guides).toEqual([{ axis: 'x', at: 100, from: 100, to: 350 }])
  })

  it('lines middles up', () => {
    const s = snapRect({ x: 300, y: 128, width: 40, height: 40 }, [target], 6)
    expect(s.dy).toBe(2) // middle 148 → 150
  })

  it('takes the nearest line, on both axes', () => {
    const s = snapRect({ x: 197, y: 203, width: 50, height: 50 }, [target], 6)
    expect(s.dx).toBe(3) // left 197 → right edge 200
    expect(s.dy).toBe(-3) // top 203 → bottom 200
  })

  it('does nothing beyond the distance, or without targets', () => {
    expect(snapRect({ x: 110, y: 400, width: 50, height: 50 }, [target], 6)).toEqual({ dx: 0, dy: 0, guides: [] })
    expect(snapRect({ x: 101, y: 0, width: 50, height: 50 }, [], 6)).toEqual({ dx: 0, dy: 0, guides: [] })
  })

  it('changes nothing when applied again', () => {
    const moving = { x: 104, y: 97, width: 50, height: 50 }
    const s = snapRect(moving, [target], 6)
    const again = snapRect({ ...moving, x: moving.x + s.dx, y: moving.y + s.dy }, [target], 6)
    expect([again.dx, again.dy]).toEqual([0, 0])
    expect(again.guides).toEqual(s.guides)
  })

  it('finds the smallest frame holding the whole box', () => {
    const big = { id: 'big', x: 0, y: 0, width: 1000, height: 1000 }
    const small = { id: 'small', x: 50, y: 50, width: 300, height: 300 }
    expect(dropFrame({ x: 60, y: 60, width: 50, height: 50 }, [big, small])?.id).toBe('small')
    expect(dropFrame({ x: 340, y: 60, width: 50, height: 50 }, [big, small])?.id).toBe('big')
    expect(dropFrame({ x: 990, y: 60, width: 50, height: 50 }, [big, small])).toBeNull()
  })
})
