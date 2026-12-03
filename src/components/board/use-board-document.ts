import { useStoreApi } from '@xyflow/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type SetStateAction } from 'react'
import { updateBoard } from '@/db/boards'
import type { Board, BoardEdge, BoardNode, NoteCardView } from '@/db/schema'
import { putBack } from '@/lib/board-put-back'
import { toBoardEdge, toBoardNode, toFlowEdge, toFlowNode, type BoardFlowEdge, type BoardFlowNode } from './flow'
import {
  EMPTY_HISTORY,
  affectedCount,
  changedIds,
  record,
  redo as redoStep,
  sameSnapshot,
  undo as undoStep,
  type History,
  type Snapshot,
} from './history'

// ---- undo history: one per board, kept for the session (it outlives the page, so going to a note and back keeps it) --

const histories = new Map<string, History>()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const getHistory = (id: string) => histories.get(id) ?? EMPTY_HISTORY
function setHistory(id: string, history: History) {
  histories.set(id, history)
  for (const listener of listeners) listener()
}

/** Open boards, so "Undo" on a message about removed items can put them back through the page (see removeItems) */
const openBoards = new Map<string, (removed: { nodes: BoardNode[]; edges: BoardEdge[] }) => void>()
export const openBoard = (id: string) => openBoards.get(id)

const snapshotOf = (board: Board): Snapshot => ({ nodes: board.nodes, edges: board.edges ?? [], noteView: board.noteView ?? 'full' })

/**
 * What the page has saved: the last committed state (what undo goes back to), and the times of its own saves, to
 * recognise them when they come back from the database.
 */
class Saved {
  private state: Snapshot
  private own = new Set<number>()
  private last = 0
  /** A change made elsewhere arrived: the undo history starts afresh */
  private stale = false

  constructor(board: Board) {
    this.state = snapshotOf(board)
  }

  get current() {
    return this.state
  }

  /** A time to save the current state with, remembered as the page's own */
  stamp() {
    const at = Math.max(Date.now(), this.last + 1)
    this.last = at
    this.own.add(at)
    return at
  }

  /** The state after a change, an undo or a redo step */
  replace(state: Snapshot) {
    this.state = state
  }

  isOwn(updatedAt: number) {
    return this.own.has(updatedAt)
  }

  /** A change from elsewhere: true if it differs from what the page has (and then the page takes it) */
  adopt(board: Board) {
    const incoming = snapshotOf(board)
    if (sameSnapshot(incoming, this.state)) return false
    this.state = incoming
    this.stale = true
    return true
  }

  /** Whether the history must be cleared (once) */
  takeStale() {
    const stale = this.stale
    this.stale = false
    return stale
  }
}

export interface CommitOptions {
  /** The arrows after the change (default: as they are); arrows to items that are gone are dropped either way */
  edges?: BoardFlowEdge[]
  /** The view new note cards start with */
  noteView?: NoteCardView
  /** Changes with the same key in quick succession are one undo step (arrow-key nudges, colour clicks) */
  merge?: string
  /** 'soon': saved once the changes stop for a moment (arrow keys held down); the page counts as busy until then */
  save?: 'now' | 'soon'
}

/** How long changes saved 'soon' wait for the next one */
const SAVE_DELAY = 300

/*
 * State model:
 *  - The database is the source of truth; React Flow runs controlled with a local copy of the nodes.
 *  - Every save is computed from an explicit next state (never from a ref that may lag a render), and the page keeps
 *    the last state it saved (`committed`): it is what an undo step goes back to, and what tells a real change apart
 *    from one that changes nothing (a drag that ended where it started).
 *  - The page's own saves come back from the database (live query); those are recognised by their time and ignored,
 *    so a late echo never replaces a newer state. Changes made elsewhere (a note deleted, a backup restored) are
 *    applied only while nothing is being dragged, resized or typed, and clear the undo history.
 */
export function useBoardDocument(board: Board) {
  const store = useStoreApi()
  const [nodes, rawSetNodes] = useState<BoardFlowNode[]>(() => board.nodes.map(toFlowNode))
  const [edges, rawSetEdges] = useState<BoardFlowEdge[]>(() => (board.edges ?? []).map(toFlowEdge))
  const [interacting, rawSetInteracting] = useState(false)
  const [editingId, rawSetEditingId] = useState<string | null>(null)
  const [seededAt, setSeededAt] = useState(board.updatedAt)

  const nodesRef = useRef(nodes)
  const edgesRef = useRef(edges)
  const interactingRef = useRef(false)
  const editingRef = useRef<string | null>(null)
  // Read while rendering (to tell own saves from changes made elsewhere), so not in a ref
  const [saved] = useState(() => new Saved(board))
  const saveTimer = useRef<number | undefined>(undefined)

  // Setters that keep the refs current, so a second change before the next render builds on the first
  const setNodes = useCallback((update: SetStateAction<BoardFlowNode[]>) => {
    rawSetNodes((prev) => {
      const next = typeof update === 'function' ? update(prev) : update
      nodesRef.current = next
      return next
    })
  }, [])
  const setEdges = useCallback((update: SetStateAction<BoardFlowEdge[]>) => {
    rawSetEdges((prev) => {
      const next = typeof update === 'function' ? update(prev) : update
      edgesRef.current = next
      return next
    })
  }, [])
  const setInteracting = useCallback((on: boolean) => {
    interactingRef.current = on
    rawSetInteracting(on)
  }, [])
  const setEditingId = useCallback((id: string | null) => {
    editingRef.current = id
    rawSetEditingId(id)
  }, [])
  useLayoutEffect(() => {
    nodesRef.current = nodes
    edgesRef.current = edges
  }, [nodes, edges])

  // Database → canvas, keeping the selection. (Render-time update: the documented way to derive state from props.)
  if (seededAt !== board.updatedAt) {
    if (saved.isOwn(board.updatedAt)) setSeededAt(board.updatedAt)
    else if (!interacting && editingId === null) {
      setSeededAt(board.updatedAt)
      if (saved.adopt(board)) {
        rawSetNodes((prev) => board.nodes.map((n) => ({ ...toFlowNode(n), selected: prev.find((p) => p.id === n.id)?.selected })))
        rawSetEdges((prev) => (board.edges ?? []).map((e) => ({ ...toFlowEdge(e), selected: prev.find((p) => p.id === e.id)?.selected })))
      }
    }
  }
  // Steps back to before a change made elsewhere could undo it (bring back cards of a deleted note): start afresh
  useEffect(() => {
    if (saved.takeStale()) setHistory(board.id, EMPTY_HISTORY)
  })

  /** Saves the last committed state (and drops a save that was waiting: this one includes it) */
  const write = useCallback(() => {
    window.clearTimeout(saveTimer.current)
    saveTimer.current = undefined
    const { nodes: savedNodes, edges: savedEdges, noteView } = saved.current
    void updateBoard(board.id, { nodes: savedNodes, edges: savedEdges, noteView }, saved.stamp())
  }, [board.id, saved])

  // Changes saved 'soon' are saved before the page goes away
  useEffect(() => {
    const flush = () => saveTimer.current !== undefined && write()
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [write])

  /**
   * Shows the new state at once, saves it and makes it one undo step. Arrows whose items are gone are dropped here,
   * whichever way the items were removed. A change that changes nothing is neither saved nor remembered.
   */
  const commit = useCallback(
    (next: BoardFlowNode[], { edges: nextEdges = edgesRef.current, noteView, merge, save = 'now' }: CommitOptions = {}) => {
      const ids = new Set(next.map((n) => n.id))
      const kept = nextEdges.filter((e) => ids.has(e.source) && ids.has(e.target))
      nodesRef.current = next
      edgesRef.current = kept
      rawSetNodes(next)
      rawSetEdges(kept)
      const before = saved.current
      const after: Snapshot = { nodes: next.map(toBoardNode), edges: kept.map(toBoardEdge), noteView: noteView ?? before.noteView }
      if (sameSnapshot(before, after)) {
        if (saveTimer.current === undefined) setInteracting(false)
        return
      }
      setHistory(board.id, record(getHistory(board.id), before, { merge }))
      saved.replace(after)
      if (save === 'soon') {
        // Busy until saved, so a change made elsewhere meanwhile doesn't replace what isn't saved yet
        setInteracting(true)
        window.clearTimeout(saveTimer.current)
        saveTimer.current = window.setTimeout(() => {
          setInteracting(false)
          write()
        }, SAVE_DELAY)
      } else {
        setInteracting(false)
        write()
      }
    },
    [board.id, setInteracting, write, saved],
  )

  const announce = useCallback((message: string) => store.setState({ ariaLiveMessage: message }), [store])

  /** One step back or forward. Not while something is dragged, resized or edited (a field has its own undo then). */
  const step = useCallback(
    (direction: 'undo' | 'redo') => {
      // (Busy only because a save is waiting doesn't count: the step includes it)
      if ((interactingRef.current && saveTimer.current === undefined) || editingRef.current !== null) return false
      const result = (direction === 'undo' ? undoStep : redoStep)(getHistory(board.id), saved.current)
      if (!result) return false
      const from = saved.current
      setHistory(board.id, result.history)
      saved.replace(result.snapshot)
      // What came back (or changed back) is selected, so you see what happened
      const changed = new Set(changedIds(from, result.snapshot))
      const byId = new Map(nodesRef.current.map((n) => [n.id, n]))
      const nextNodes = result.snapshot.nodes.map((n) => {
        const now = byId.get(n.id)
        const same = now && JSON.stringify(toBoardNode(now)) === JSON.stringify(n)
        return { ...(same ? now : toFlowNode(n)), selected: changed.has(n.id) }
      })
      const nextEdges = result.snapshot.edges.map(toFlowEdge)
      nodesRef.current = nextNodes
      edgesRef.current = nextEdges
      rawSetNodes(nextNodes)
      rawSetEdges(nextEdges)
      setInteracting(false)
      write()
      const count = affectedCount(from, result.snapshot)
      announce(`${direction === 'undo' ? 'Undone' : 'Redone'}${count ? `, ${count} item${count === 1 ? '' : 's'}` : ''}`)
      return true
    },
    [board.id, write, announce, setInteracting, saved],
  )
  const undo = useCallback(() => step('undo'), [step])
  const redo = useCallback(() => step('redo'), [step])

  const history = useSyncExternalStore(subscribe, () => getHistory(board.id))

  /** Removed items back on the board (the message's Undo), as one step of its own */
  const putBackItems = useCallback(
    (removed: { nodes: BoardNode[]; edges: BoardEdge[] }) => {
      const back = putBack({ nodes: nodesRef.current.map(toBoardNode), edges: edgesRef.current.map(toBoardEdge) }, removed)
      const byId = new Map(nodesRef.current.map((n) => [n.id, n]))
      const returned = new Set(removed.nodes.map((n) => n.id))
      commit(
        back.nodes.map((n) => {
          const now = byId.get(n.id)
          return now ? { ...now, selected: false } : { ...toFlowNode(n), selected: returned.has(n.id) }
        }),
        { edges: back.edges.map((e) => edgesRef.current.find((f) => f.id === e.id) ?? toFlowEdge(e)) },
      )
    },
    [commit],
  )
  useEffect(() => {
    openBoards.set(board.id, putBackItems)
    return () => {
      if (openBoards.get(board.id) === putBackItems) openBoards.delete(board.id)
    }
  }, [board.id, putBackItems])

  return {
    nodes,
    edges,
    setNodes,
    setEdges,
    nodesRef,
    edgesRef,
    interacting,
    interactingRef,
    setInteracting,
    editingId,
    setEditingId,
    commit,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    announce,
  }
}

export type BoardDocument = ReturnType<typeof useBoardDocument>
