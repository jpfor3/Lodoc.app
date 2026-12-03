import { useReactFlow, type XYPosition } from '@xyflow/react'
import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { isImageFile } from '@/db/assets'
import { db } from '@/db/db'
import type { Note } from '@/db/schema'
import { isTyping, menuOrDialogOpen } from '@/lib/keyboard'
import { notify } from '@/lib/notify'
import { classifyText, clipMiddle, fromClip, parseClip, serializeClip, toClip, CLIP_TYPE, type Clip } from './clipboard'
import { framesFirst, itemLabel, toBoardEdge, toBoardNode, toFlowEdge, toFlowNode } from './flow'
import type { AddItems } from './use-add-items'
import type { BoardDocument } from './use-board-document'

/**
 * The last copied items, also kept here: some browsers drop a clipboard type of their own, and the board's menu can
 * paste without asking for the clipboard. Its text says whether the clipboard still holds it.
 */
let lastClip: { clip: Clip; text: string } | null = null

/** Something to paste from the menu without reading the clipboard (the last items copied in this app) */
export const hasLastClip = () => lastClip !== null

const ALREADY_THERE = 'A note can be on a board only once: its card is already here.'

/**
 * Copy, cut and paste on the board (Ctrl+C, X, V, and Duplicate). Board items go on the clipboard as items (and as
 * their names, for pasting anywhere else); pasted here they keep their layout and their arrows. Pasted images become
 * images, a web address or text becomes a text item. The clipboard events are used rather than keys, so no permission
 * is needed; text fields, the card editor and selected text keep their own copy and paste.
 */
export function useBoardClipboard(
  doc: BoardDocument,
  add: AddItems,
  { container, notes, settle, removeItems }: {
    container: RefObject<HTMLDivElement | null>
    notes: Map<string, Note>
    settle: (ids: string[]) => void
    removeItems: (nodeIds: string[], edgeIds: string[], verb?: string) => void
  },
) {
  const rf = useReactFlow()
  const { nodesRef, edgesRef, commit } = doc
  const { viewportCenter, focusNode, addImages, addText } = add
  const notesRef = useRef(notes)
  useEffect(() => {
    notesRef.current = notes
  }, [notes])

  // Where the pointer last was over the board (screen), so pasted things land under it
  const pointer = useRef<{ x: number; y: number } | null>(null)
  useEffect(() => {
    const el = container.current
    if (!el) return
    const move = (e: PointerEvent) => (pointer.current = { x: e.clientX, y: e.clientY })
    const leave = () => (pointer.current = null)
    el.addEventListener('pointermove', move, { passive: true })
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [container])

  /**
   * Pasting the same thing again at the same spot steps each copy down and to the right, so none hides another; so
   * does pasting items right where they were copied from (`from`: the middle of the copied items).
   */
  const lastPaste = useRef<{ key: string; at: XYPosition; count: number } | null>(null)
  const pastePoint = useCallback(
    (key: string, at?: XYPosition, from?: XYPosition): XYPosition => {
      const anchor = at ?? (pointer.current ? rf.screenToFlowPosition(pointer.current) : viewportCenter())
      const near = (p: XYPosition, q: XYPosition, by: number) => Math.abs(p.x - q.x) < by && Math.abs(p.y - q.y) < by
      const last = lastPaste.current
      const again = last && last.key === key && near(last.at, anchor, 4)
      const count = again ? last.count + 1 : from && near(from, anchor, 12) ? 1 : 0
      lastPaste.current = { key, at: anchor, count }
      return { x: anchor.x + count * 24, y: anchor.y + count * 24 }
    },
    [rf, viewportCenter],
  )

  /** The selected items as a clip, and their names as text */
  const selectionClip = useCallback(() => {
    const selected = nodesRef.current.filter((n) => n.selected)
    if (!selected.length) return null
    const clip = toClip(selected.map(toBoardNode), edgesRef.current.map(toBoardEdge))
    return { clip, text: selected.map((n) => itemLabel(n.data, notesRef.current)).join('\n') }
  }, [nodesRef, edgesRef])

  /** Adds a clip's items (with new ids, selected) and arrows; `at`: centred there, otherwise beside the originals */
  const addClip = useCallback(
    async (clip: Clip, at?: XYPosition) => {
      // From another device (or a backup of it): images and notes that aren't here are left out
      const assetIds = clip.nodes.flatMap((n) => (n.type === 'image' ? [n.assetId] : []))
      const noteIds = clip.nodes.flatMap((n) => (n.type === 'note' ? [n.noteId] : []))
      const [assets, foundNotes] = await Promise.all([db.assets.bulkGet(assetIds), db.notes.bulkGet(noteIds)])
      const haveAsset = new Set(assets.flatMap((a) => (a ? [a.id] : [])))
      const haveNote = new Set(foundNotes.flatMap((n) => (n ? [n.id] : [])))
      const usable = clip.nodes.filter((n) => (n.type === 'image' ? haveAsset.has(n.assetId) : n.type === 'note' ? haveNote.has(n.noteId) : true))
      const missing = clip.nodes.length - usable.length

      const pasted = fromClip(
        { ...clip, nodes: usable },
        { nodes: nodesRef.current.map(toBoardNode), edges: edgesRef.current.map(toBoardEdge) },
        at ? { at } : {},
      )
      if (!pasted.nodes.length && !pasted.edges.length) {
        if (pasted.existing.length) {
          focusNode(pasted.existing[0])
          notify(ALREADY_THERE)
        } else if (missing) notify("These items aren't on this device.")
        return
      }
      const added = new Set(pasted.nodes.map((n) => n.id))
      commit(
        framesFirst([
          ...nodesRef.current.map((n) => (n.selected ? { ...n, selected: false } : n)),
          ...pasted.nodes.map((n) => ({ ...toFlowNode(n), selected: true })),
        ]),
        { edges: [...edgesRef.current, ...pasted.edges.map(toFlowEdge)] },
      )
      settle([...added])
      if (missing) notify(`${missing} item${missing === 1 ? " wasn't" : "s weren't"} pasted: ${missing === 1 ? "it isn't" : "they aren't"} on this device.`)
    },
    [nodesRef, edgesRef, commit, settle, focusNode],
  )

  /** Duplicate (Ctrl+D): copies of the selected items beside them, with the arrows between them */
  const duplicate = useCallback(() => {
    const selection = selectionClip()
    if (!selection) return
    if (selection.clip.nodes.every((n) => n.type === 'note')) {
      notify(ALREADY_THERE)
      return
    }
    void addClip(selection.clip)
  }, [selectionClip, addClip])

  /** Paste from the board's menu: the last items copied here, or what the clipboard holds (if the browser lets us read it) */
  const pasteHere = useCallback(
    async (at?: XYPosition) => {
      try {
        const items = await navigator.clipboard.read()
        for (const item of items) {
          const image = item.types.find((t) => t.startsWith('image/'))
          if (image) {
            const blob = await item.getType(image)
            return void addImages([new File([blob], 'Pasted image', { type: image })], at)
          }
        }
        const text = await navigator.clipboard.readText()
        const clip = (lastClip && text === lastClip.text ? lastClip.clip : null) ?? parseClip(text)
        if (clip) return void addClip(clip, pastePoint(serializeClip(clip), at, clipMiddle(clip)))
        const kind = classifyText(text)
        if (kind) addText(at ?? pastePoint(text), kind.kind === 'url' ? kind.url : kind.text)
      } catch {
        // Reading the clipboard wasn't allowed: what was copied here still works
        if (lastClip) void addClip(lastClip.clip, pastePoint(serializeClip(lastClip.clip), at, clipMiddle(lastClip.clip)))
        else notify('Press Ctrl+V to paste here.')
      }
    },
    [addClip, addImages, addText, pastePoint],
  )

  const copySelection = useCallback(() => {
    const selection = selectionClip()
    if (!selection) return false
    lastClip = selection
    void navigator.clipboard?.writeText(selection.text).catch(() => undefined)
    return true
  }, [selectionClip])

  useEffect(() => {
    /** The board's own copy and paste: not in a text field, not with text selected, not while a menu or dialog is open */
    const ours = (e: ClipboardEvent) => {
      if (e.defaultPrevented || isTyping(e.target) || menuOrDialogOpen()) return false
      const active = document.activeElement
      if (active && active !== document.body && !container.current?.contains(active)) return false
      const selection = window.getSelection()
      return !selection || selection.isCollapsed
    }
    const onCopy = (e: ClipboardEvent) => {
      if (!ours(e)) return
      const selection = selectionClip()
      if (!selection || !e.clipboardData) return
      e.preventDefault()
      e.clipboardData.setData(CLIP_TYPE, serializeClip(selection.clip))
      e.clipboardData.setData('text/plain', selection.text)
      lastClip = selection
      if (e.type === 'cut') {
        const ids = new Set(selection.clip.nodes.map((n) => n.id))
        removeItems([...ids], [], 'Cut')
      }
    }
    const onPaste = (e: ClipboardEvent) => {
      if (!ours(e) || !e.clipboardData) return
      const data = e.clipboardData
      const text = data.getData('text/plain')
      const clip = parseClip(data.getData(CLIP_TYPE)) ?? (lastClip && text && text === lastClip.text ? lastClip.clip : null) ?? parseClip(text)
      if (clip) {
        e.preventDefault()
        void addClip(clip, pastePoint(serializeClip(clip), undefined, clipMiddle(clip)))
        return
      }
      const files = [...data.files].filter(isImageFile)
      if (files.length) {
        e.preventDefault()
        void addImages(files, pastePoint(files.map((f) => f.name).join()))
        return
      }
      const kind = classifyText(text)
      if (!kind) return
      e.preventDefault()
      addText(pastePoint(text), kind.kind === 'url' ? kind.url : kind.text)
    }
    document.addEventListener('copy', onCopy)
    document.addEventListener('cut', onCopy)
    document.addEventListener('paste', onPaste)
    return () => {
      document.removeEventListener('copy', onCopy)
      document.removeEventListener('cut', onCopy)
      document.removeEventListener('paste', onPaste)
    }
  }, [container, selectionClip, addClip, addImages, addText, pastePoint, removeItems])

  return { duplicate, pasteHere, copySelection }
}
