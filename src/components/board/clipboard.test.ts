import { describe, expect, it } from 'vitest'
import type { BoardEdge, BoardNode } from '@/db/schema'
import { classifyText, clipMiddle, fromClip, parseClip, serializeClip, toClip } from './clipboard'

const text = (id: string, x = 0, y = 0): BoardNode => ({ id, type: 'text', text: id, size: 'm', x, y, width: 100, height: 40 })
const card = (id: string, noteId: string, x = 0, y = 0): BoardNode => ({ id, type: 'note', noteId, x, y, width: 300, height: 240 })
const sticky = (id: string): BoardNode => ({ id, type: 'sticky', text: 'Hi', color: 'mint', x: 0, y: 0, width: 200, height: 200 })
const edge = (id: string, source: string, target: string): BoardEdge => ({ id, source, target })

let n = 0
const ids = () => `new${++n}`

describe('board clipboard', () => {
  it('copies the arrows between copied items only', () => {
    const clip = toClip([text('a'), text('b')], [edge('e1', 'a', 'b'), edge('e2', 'b', 'c')])
    expect(clip.edges.map((e) => e.id)).toEqual(['e1'])
  })

  it('reads back what it wrote, and nothing else', () => {
    const clip = toClip([text('a'), sticky('s')], [])
    expect(parseClip(serializeClip(clip))).toEqual(clip)
    expect(parseClip('hello')).toBeNull()
    expect(parseClip(JSON.stringify({ app: 'lodoc', kind: 'board-items', version: 1, nodes: [{ id: 'x', type: 'unknown' }], edges: [] }))).toBeNull()
  })

  it('gives pasted items new ids and moves them beside the originals, with their arrows', () => {
    n = 0
    const clip = toClip([text('a', 0, 0), text('b', 200, 0)], [edge('e1', 'a', 'b')])
    const pasted = fromClip(clip, { nodes: [], edges: [] }, {}, ids)
    expect(pasted.nodes.map((p) => [p.id, p.x, p.y])).toEqual([
      ['new1', 24, 24],
      ['new2', 224, 24],
    ])
    expect(pasted.edges).toEqual([{ id: 'new3', source: 'new1', target: 'new2' }])
  })

  it('centres pasted items on a point, keeping their layout', () => {
    const clip = toClip([text('a', 0, 0), text('b', 200, 100)], [])
    const pasted = fromClip(clip, { nodes: [], edges: [] }, { at: { x: 1000, y: 1000 } }, ids)
    // the box 0,0 – 300,140 has its middle at 150,70
    expect(pasted.nodes.map((p) => [p.x, p.y])).toEqual([
      [850, 930],
      [1050, 1030],
    ])
  })

  it('uses the card already on the board for a note instead of adding a second one', () => {
    const clip = toClip([card('c', 'note1'), text('t')], [edge('e1', 't', 'c')])
    const pasted = fromClip(clip, { nodes: [card('here', 'note1')], edges: [] }, {}, ids)
    expect(pasted.nodes.map((p) => p.type)).toEqual(['text'])
    expect(pasted.existing).toEqual(['here'])
    expect(pasted.edges[0].target).toBe('here')
  })

  it('leaves out arrows that exist already', () => {
    const clip = toClip([card('c', 'note1'), card('d', 'note2')], [edge('e1', 'c', 'd')])
    const board = { nodes: [card('c', 'note1'), card('d', 'note2')], edges: [edge('e1', 'c', 'd')] }
    const pasted = fromClip(clip, board, {}, ids)
    expect(pasted.nodes).toEqual([])
    expect(pasted.edges).toEqual([])
    expect(pasted.existing).toEqual(['c', 'd'])
  })

  it('tells web addresses from text', () => {
    expect(classifyText('  https://example.com/a?b=c ')).toEqual({ kind: 'url', url: 'https://example.com/a?b=c' })
    expect(classifyText('see https://example.com')).toEqual({ kind: 'text', text: 'see https://example.com' })
    expect(classifyText('   ')).toBeNull()
  })

  it('knows where the copied items were', () => {
    expect(clipMiddle(toClip([text('a', 0, 0), text('b', 200, 60)], []))).toEqual({ x: 150, y: 50 })
    expect(clipMiddle(toClip([], []))).toBeUndefined()
  })
})
