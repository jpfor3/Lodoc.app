import { nanoid } from 'nanoid'
import { z } from 'zod'
import type { BoardEdge, BoardNode } from '@/db/schema'
import { boardEdgeSchema, boardNodeSchema } from '@/lib/board-schema'
import { bounds, center, type Point } from './geometry'

// Copy and paste of board items: what goes on the clipboard, and how a clip lands on a board. No DOM, no database
// (use-board-clipboard.ts does the clipboard events and checks images).

/** The clipboard type for board items; plain text (the items' names) goes along for pasting anywhere else */
export const CLIP_TYPE = 'application/x-lodoc-board'

export interface Clip {
  app: 'lodoc'
  kind: 'board-items'
  version: 1
  nodes: BoardNode[]
  edges: BoardEdge[]
}

const clipSchema = z.object({
  app: z.literal('lodoc'),
  kind: z.literal('board-items'),
  version: z.literal(1),
  nodes: z.array(boardNodeSchema),
  edges: z.array(boardEdgeSchema),
})

/** The items, and the arrows that run between two of them (arrows to items left behind stay behind) */
export function toClip(nodes: BoardNode[], edges: BoardEdge[]): Clip {
  const ids = new Set(nodes.map((n) => n.id))
  return { app: 'lodoc', kind: 'board-items', version: 1, nodes, edges: edges.filter((e) => ids.has(e.source) && ids.has(e.target)) }
}

export const serializeClip = (clip: Clip) => JSON.stringify(clip)

/** A clip from the clipboard's text, or null if it isn't one (or is damaged) */
export function parseClip(text: string): Clip | null {
  try {
    const parsed = clipSchema.safeParse(JSON.parse(text))
    return parsed.success ? (parsed.data as Clip) : null
  } catch {
    return null
  }
}

export interface Pasted {
  /** New items, with new ids, placed where they go */
  nodes: BoardNode[]
  /** New arrows between them (or to the cards already on the board that stand in for copied ones) */
  edges: BoardEdge[]
  /** Cards already on the board for notes in the clip: a note has one card per board, so these are used instead */
  existing: string[]
}

/** The middle of the copied items, where they were copied from */
export const clipMiddle = (clip: Clip): Point | undefined => (clip.nodes.length ? center(bounds(clip.nodes)) : undefined)

/**
 * How a clip lands on a board. Everything gets a new id and keeps its layout: centred on `at` if given, otherwise
 * moved by `offset` from where it was copied. A note that already has a card on the board isn't added again; arrows to
 * it attach to that card. Arrows that would exist twice, or point at their own start, are left out.
 */
export function fromClip(
  clip: Clip,
  board: { nodes: BoardNode[]; edges: BoardEdge[] },
  { at, offset = { x: 24, y: 24 } }: { at?: Point; offset?: Point } = {},
  newId: () => string = nanoid,
): Pasted {
  const cardOf = new Map(board.nodes.flatMap((n) => (n.type === 'note' ? [[n.noteId, n.id] as const] : [])))
  const ids = new Map<string, string>()
  const existing: string[] = []
  const added: BoardNode[] = []
  for (const n of clip.nodes) {
    const card = n.type === 'note' ? cardOf.get(n.noteId) : undefined
    if (card) {
      ids.set(n.id, card)
      existing.push(card)
      continue
    }
    const id = newId()
    ids.set(n.id, id)
    if (n.type === 'note') cardOf.set(n.noteId, id)
    added.push({ ...n, id })
  }

  const box = bounds(added)
  const middle = center(box)
  const shift = at ? { x: at.x - middle.x, y: at.y - middle.y } : offset
  const nodes = added.map((n) => ({ ...n, x: Math.round(n.x + shift.x), y: Math.round(n.y + shift.y) }))

  const pairs = new Set(board.edges.map((e) => `${e.source}>${e.target}`))
  const edges: BoardEdge[] = []
  for (const e of clip.edges) {
    const source = ids.get(e.source)
    const target = ids.get(e.target)
    if (!source || !target || source === target || pairs.has(`${source}>${target}`)) continue
    pairs.add(`${source}>${target}`)
    edges.push({ ...e, id: newId(), source, target })
  }
  return { nodes, edges, existing: [...new Set(existing)] }
}

/** Pasted text that isn't a clip: a web address on its own, or text */
export function classifyText(text: string): { kind: 'url'; url: string } | { kind: 'text'; text: string } | null {
  const trimmed = text.trim()
  if (!trimmed) return null
  if (/^https?:\/\/\S+$/i.test(trimmed)) return { kind: 'url', url: trimmed }
  return { kind: 'text', text: trimmed }
}
