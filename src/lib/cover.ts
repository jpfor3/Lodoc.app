import type { Note } from '@/db/schema'
import { defaultGradient, gradientById } from './gradients'
import { illustrationById } from './illustrations'

/** `auto`: a gradient the note got because it was never given a cover (cards show it as a thin band) */
export type ResolvedCover =
  | { kind: 'image'; assetId: string }
  | { kind: 'gradient'; id: string; auto?: boolean }
  | { kind: 'illustration'; id: string }

/**
 * What a note shows as its cover. A note that was never given one gets a generated gradient; `cover: null` means the
 * user removed it on purpose.
 */
export function resolveCover(note: Pick<Note, 'id' | 'cover'>): ResolvedCover | null {
  if (note.cover === null) return null
  if (note.cover === undefined) return { kind: 'gradient', id: defaultGradient(note.id).id, auto: true }
  if ('assetId' in note.cover) return { kind: 'image', assetId: note.cover.assetId }
  if ('illustration' in note.cover) return { kind: 'illustration', id: illustrationById(note.cover.illustration).id }
  return { kind: 'gradient', id: gradientById(note.cover.gradient).id }
}
