import { describe, expect, it } from 'vitest'
import { align, bringToFront, carryAlong, distribute, sendToBack, topLevel, type Item } from './arrange'

const item = (id: string, x: number, y: number, width = 50, height = 50, frame = false): Item => ({ id, x, y, width, height, frame })

describe('arranging', () => {
  it('carries what lies on a moved frame along', () => {
    const items = [item('f', 0, 0, 300, 300, true), item('in', 10, 10), item('out', 400, 0), item('half', 280, 10)]
    const moves = carryAlong(items, new Map([['f', { x: 100, y: 50 }]]))
    expect(moves.get('in')).toEqual({ x: 110, y: 60 })
    expect(moves.has('out')).toBe(false)
    expect(moves.has('half')).toBe(false)
  })

  it('leaves an item with a move of its own alone', () => {
    const items = [item('f', 0, 0, 300, 300, true), item('in', 10, 10)]
    const moves = carryAlong(items, new Map([['f', { x: 100, y: 0 }], ['in', { x: 0, y: 500 }]]))
    expect(moves.get('in')).toEqual({ x: 0, y: 500 })
  })

  it('arranges only what is not on a selected frame', () => {
    const items = [item('f', 0, 0, 300, 300, true), item('in', 10, 10), item('out', 400, 0)]
    expect(topLevel(items).map((i) => i.id)).toEqual(['f', 'out'])
  })

  it('aligns to the box around all of them', () => {
    const items = [item('a', 0, 0, 50), item('b', 100, 40, 100)]
    expect(align(items, 'left').get('b')).toEqual({ x: 0, y: 40 })
    expect(align(items, 'right').get('a')).toEqual({ x: 150, y: 0 })
    expect(align(items, 'center').get('a')).toEqual({ x: 75, y: 0 })
    expect(align(items, 'bottom').get('a')).toEqual({ x: 0, y: 40 })
    expect(align(items, 'middle').get('b')).toEqual({ x: 100, y: 20 })
  })

  it('spaces three or more evenly, the outer ones staying put', () => {
    const items = [item('a', 0, 0, 50), item('c', 300, 0, 100), item('b', 60, 0, 50)]
    const moves = distribute(items, 'x')
    expect(moves.get('a')).toEqual({ x: 0, y: 0 })
    expect(moves.get('c')).toEqual({ x: 300, y: 0 })
    // span 400, sizes 200: two gaps of 100
    expect(moves.get('b')).toEqual({ x: 150, y: 0 })
    expect(distribute(items.slice(0, 2), 'x').size).toBe(0)
  })

  it('changes the order, frames staying behind everything', () => {
    const nodes = [
      { id: 'f1', data: { type: 'frame' } },
      { id: 'f2', data: { type: 'frame' } },
      { id: 'a', data: { type: 'text' } },
      { id: 'b', data: { type: 'note' } },
    ]
    expect(bringToFront(nodes, new Set(['a', 'f1'])).map((n) => n.id)).toEqual(['f2', 'f1', 'b', 'a'])
    expect(sendToBack(nodes, new Set(['b', 'f2'])).map((n) => n.id)).toEqual(['f2', 'f1', 'b', 'a'])
  })
})
