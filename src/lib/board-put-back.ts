import type { BoardEdge, BoardNode } from '@/db/schema'

type Items = { nodes: BoardNode[]; edges: BoardEdge[] }

/**
 * Removed items put back on a board ("Undo" on the message after removing them), whatever happened on it since:
 * what is back already stays as it is, a note that got a new card meanwhile doesn't get a second one, and arrows only
 * come back where both their items are there again. Frames go back behind the other items.
 */
export function putBack(board: Items, removed: Items): Items {
  const ids = new Set(board.nodes.map((n) => n.id))
  const notes = new Set(board.nodes.flatMap((n) => (n.type === 'note' ? [n.noteId] : [])))
  const back = removed.nodes.filter((n) => !ids.has(n.id) && !(n.type === 'note' && notes.has(n.noteId)))
  const all = [...board.nodes, ...back]
  const nodes = [...all.filter((n) => n.type === 'frame'), ...all.filter((n) => n.type !== 'frame')]

  const present = new Set(nodes.map((n) => n.id))
  const edgeIds = new Set(board.edges.map((e) => e.id))
  const pairs = new Set(board.edges.map((e) => `${e.source}>${e.target}`))
  const edges = [...board.edges]
  for (const e of removed.edges) {
    const pair = `${e.source}>${e.target}`
    if (edgeIds.has(e.id) || pairs.has(pair) || !present.has(e.source) || !present.has(e.target)) continue
    pairs.add(pair)
    edges.push(e)
  }
  return { nodes, edges }
}
