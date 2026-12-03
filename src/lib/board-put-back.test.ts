import { describe, expect, it } from 'vitest'
import type { BoardEdge, BoardNode } from '@/db/schema'
import { putBack } from './board-put-back'

const text = (id: string): BoardNode => ({ id, type: 'text', text: id, size: 'm', x: 0, y: 0, width: 100, height: 40 })
const frame = (id: string): BoardNode => ({ id, type: 'frame', title: id, x: 0, y: 0, width: 400, height: 400 })
const card = (id: string, noteId: string): BoardNode => ({ id, type: 'note', noteId, x: 0, y: 0, width: 300, height: 240 })
const edge = (id: string, source: string, target: string): BoardEdge => ({ id, source, target })

describe('putting removed items back', () => {
  it('puts items and their arrows back, frames behind', () => {
    const back = putBack({ nodes: [text('a')], edges: [] }, { nodes: [text('b'), frame('f')], edges: [edge('e', 'a', 'b')] })
    expect(back.nodes.map((n) => n.id)).toEqual(['f', 'a', 'b'])
    expect(back.edges.map((e) => e.id)).toEqual(['e'])
  })

  it('does not bring back what is there already, a second card for a note, or arrows to missing items', () => {
    const back = putBack(
      { nodes: [text('a'), card('new', 'n1')], edges: [] },
      { nodes: [text('a'), card('old', 'n1')], edges: [edge('e1', 'a', 'old'), edge('e2', 'a', 'gone')] },
    )
    expect(back.nodes.map((n) => n.id)).toEqual(['a', 'new'])
    expect(back.edges).toEqual([])
  })
})
