import { createBoard } from '@/db/boards'
import { createNote } from '@/db/notes'

/** Longer titles are cut here: the field on the About page is for a title, not for a whole note */
const TITLE_MAX = 200

/**
 * The About page's "Start a note" field opens Lodoc with ?note=<title>, its "or start a board" with ?board. The
 * note (or board) is made and opened in place of the link, and the parameter is taken out of the URL (like
 * ?journal), so a reload or Back doesn't make another one. An empty field just opens Lodoc. Returns whether the
 * URL asked for anything.
 */
export async function createFromUrl(): Promise<boolean> {
  const params = new URLSearchParams(location.search)
  if (!params.has('note') && !params.has('board')) return false
  const board = params.has('board')
  const title = (params.get('note') ?? '').replace(/\s+/g, ' ').trim().slice(0, TITLE_MAX)
  params.delete('note')
  params.delete('board')
  const search = params.toString()
  const keep = (hash: string) => history.replaceState(null, '', location.pathname + (search ? `?${search}` : '') + hash)
  keep(location.hash)
  if (board) keep(`#/board/${encodeURIComponent(await createBoard())}`)
  // A titled note is kept even if nothing more is written in it (only untitled, untouched ones are discarded)
  else if (title) keep(`#/note/${encodeURIComponent(await createNote(null, title))}`)
  return true
}
