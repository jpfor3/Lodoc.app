import { describe, expect, it } from 'vitest'
import { ARROW_GAP, borderPoint, bounds, contains, curveControl, curvedArrow, onCurve, straightArrow } from './geometry'

const box = { x: 0, y: 0, width: 100, height: 50 }

describe('geometry', () => {
  it('finds where a line leaves a box, on each side, plus the gap', () => {
    const near = (p: { x: number; y: number }, x: number, y: number) => {
      expect(p.x).toBeCloseTo(x)
      expect(p.y).toBeCloseTo(y)
    }
    near(borderPoint(box, { x: 500, y: 25 }), 100 + ARROW_GAP, 25)
    near(borderPoint(box, { x: -500, y: 25 }), -ARROW_GAP, 25)
    near(borderPoint(box, { x: 50, y: 500 }), 50, 50 + ARROW_GAP)
    near(borderPoint(box, { x: 50, y: -500 }), 50, -ARROW_GAP)
    near(borderPoint(box, { x: 50, y: 25 }), 50, 25)
  })

  it('puts boxes around boxes and tells what lies inside', () => {
    expect(bounds([box, { x: 200, y: -10, width: 10, height: 10 }])).toEqual({ x: 0, y: -10, width: 210, height: 60 })
    expect(contains(box, { x: 10, y: 10, width: 20, height: 20 })).toBe(true)
    expect(contains(box, { x: 90, y: 10, width: 20, height: 20 })).toBe(false)
  })

  it('draws a straight arrow between facing edges, label in the middle', () => {
    const a = straightArrow(box, { x: 300, y: 0, width: 100, height: 50 })
    expect(a.start).toEqual({ x: 106, y: 25 })
    expect(a.end).toEqual({ x: 294, y: 25 })
    expect(a.label).toEqual({ x: 200, y: 25 })
    expect(a.line.startsWith('M 106,25 L')).toBe(true)
  })

  it('bends a curved arrow to one side, which flips when reversed', () => {
    const left = curveControl({ x: 0, y: 0 }, { x: 100, y: 0 })
    const right = curveControl({ x: 100, y: 0 }, { x: 0, y: 0 })
    expect(left.x).toBe(50)
    expect(right.x).toBe(50)
    expect(Math.sign(left.y)).toBe(-Math.sign(right.y))
    expect(Math.abs(left.y)).toBe(24) // at least 24 for short lines
    expect(Math.abs(curveControl({ x: 0, y: 0 }, { x: 2000, y: 0 }).y)).toBe(120) // at most 120
  })

  it('puts the label of a curved arrow on the curve, and its head along it', () => {
    const from = box
    const to = { x: 400, y: 0, width: 100, height: 50 }
    const a = curvedArrow(from, to)
    const control = curveControl({ x: 50, y: 25 }, { x: 450, y: 25 })
    expect(a.label).toEqual(onCurve(a.start, control, a.end, 0.5))
    expect(a.line).toContain(' Q ')
    // The head's tip is the end of the arrow
    expect(a.head.startsWith(`M ${a.end.x},${a.end.y}`)).toBe(true)
  })
})
