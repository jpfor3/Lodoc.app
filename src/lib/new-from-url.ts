import { createBoard } from '@/db/boards'
import { db } from '@/db/db'
import { createNote } from '@/db/notes'
import type { StoredBlock } from '@/db/schema'
import { p } from './blocks'
import { openGuideNote } from './guide'

/** Longer titles and texts are cut here: the card on the About page is for a start, not for a whole book */
const TITLE_MAX = 200
const TEXT_MAX = 4000

/** The text as paragraphs: one per line, empty lines left out */
function paragraphs(text: string): StoredBlock[] {
  return text
    .slice(0, TEXT_MAX)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => p(line))
}

/**
 * The About page's note card opens Lodoc with ?note=<title>&text=<text>, its "Start a board" with ?board and its
 * "Take the tour" with ?guide (the Getting started note). The note (or board) is made and opened in place of the
 * link, and the parameters are taken out of the URL (like ?journal), so a reload or Back doesn't make another one.
 * An empty card just opens Lodoc. Returns whether the URL asked for anything.
 */
export async function createFromUrl(): Promise<boolean> {
  const params = new URLSearchParams(location.search)
  if (!params.has('note') && !params.has('text') && !params.has('board') && !params.has('guide')) return false
  const board = params.has('board')
  const guide = params.has('guide')
  const title = (params.get('note') ?? '').replace(/\s+/g, ' ').trim().slice(0, TITLE_MAX)
  const content = paragraphs(params.get('text') ?? '')
  for (const key of ['note', 'text', 'board', 'guide']) params.delete(key)
  const search = params.toString()
  const keep = (hash: string) => history.replaceState(null, '', location.pathname + (search ? `?${search}` : '') + hash)
  keep(location.hash)
  const open = (kind: 'note' | 'board', id: string) => keep(`#/${kind}/${encodeURIComponent(id)}`)
  if (board) open('board', await createBoard())
  else if (guide) open('note', await openGuideNote())
  // A note with a title or text is kept even if nothing more is written in it (only empty, untouched ones go)
  else if (title || content.length) {
    const id = await createNote(null, title)
    if (content.length) await db.notes.update(id, { content, updatedAt: Date.now() })
    open('note', id)
  }
  return true
}
