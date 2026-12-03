import { applyNodeChanges, useReactFlow, type NodeChange } from '@xyflow/react'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { isTouchScreen } from '@/lib/keyboard'
import { carryAlong, type Item } from './arrange'
import { insideFrame, nodeRect, type BoardFlowNode } from './flow'
import { bounds, type Point, type Rect } from './geometry'
import { dropFrame, snapRect, type Guide } from './snap'
import type { BoardDocument } from './use-board-document'

/** How close (on screen) an edge must come to another item's to snap to it */
const SNAP_DISTANCE = 6
const SNAP_DISTANCE_TOUCH = 10
/** At most this many items are snap targets: the ones in and around the view */
const MAX_TARGETS = 300

interface Drag {
  /** The items being dragged (the selection), with their sizes */
  dragged: Set<string>
  sizes: Map<string, { width: number; height: number }>
  /** Items lying on a dragged frame: they move along with it, from where they were when the drag started */
  carried: Map<string, { frame: string; start: Point }>
  frameStarts: Map<string, Point>
  /** What the dragged items can snap to, and the frames they can be dropped into */
  targets: Rect[]
  frames: (Rect & { id: string })[]
  /** Where everything moving was last shown: what is saved when the drag ends */
  last: Map<string, Point>
}

/** An item as the arrange helpers see it */
export const toItem = (n: BoardFlowNode): Item => ({ id: n.id, frame: n.data.type === 'frame', ...nodeRect(n) })

/**
 * Moving items on the board: dragging with snapping to other items (guides show what lines up; Alt turns it off),
 * frames carrying what lies on them, the frame something is dragged into lit up, and moves with the arrow keys
 * (React Flow's own, which it never reports as finished) saved like a drag.
 *
 * Everything happens in `onNodesChange`, where the positions React Flow wants to show arrive: the snapped positions
 * are what is shown and saved, and carried items follow the snapped frame.
 */
export function useBoardDrag(doc: BoardDocument, container: RefObject<HTMLDivElement | null>, settle: (ids: string[]) => void) {
  const rf = useReactFlow()
  const { nodesRef, setNodes, setInteracting, commit } = doc
  const drag = useRef<Drag | null>(null)
  const alt = useRef(false)
  const [guides, setGuides] = useState<Guide[]>([])
  const [dropFrameId, setDropFrameId] = useState<string | null>(null)

  // Alt held while dragging turns snapping off; also keeps Firefox's menu bar from opening when it is let go
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Alt') return
      alt.current = e.type === 'keydown'
      if (drag.current) e.preventDefault()
    }
    const onPointer = (e: PointerEvent) => (alt.current = e.altKey)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('pointermove', onPointer, { capture: true, passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('pointermove', onPointer, { capture: true })
    }
  }, [])

  /** An item's box as drawn: a text item grows past its set height with its text */
  const drawnRect = useCallback(
    (n: BoardFlowNode): Rect => {
      const measured = rf.getInternalNode(n.id)?.measured
      const r = nodeRect(n)
      return { ...r, width: measured?.width ?? r.width, height: measured?.height ?? r.height }
    },
    [rf],
  )

  const startDrag = useCallback(
    (dragged: BoardFlowNode[]) => {
      setInteracting(true)
      const all = nodesRef.current
      const draggedIds = new Set(dragged.map((n) => n.id))
      const carried = new Map<string, { frame: string; start: Point }>()
      const frameStarts = new Map<string, Point>()
      for (const frame of dragged.filter((n) => n.data.type === 'frame')) {
        frameStarts.set(frame.id, frame.position)
        for (const n of insideFrame(frame, all)) {
          if (!draggedIds.has(n.id) && !carried.has(n.id)) carried.set(n.id, { frame: frame.id, start: n.position })
        }
      }
      // Snap targets: what isn't moving, in and around the view
      const view = container.current?.getBoundingClientRect()
      const from = view ? rf.screenToFlowPosition({ x: view.left, y: view.top }) : { x: -Infinity, y: -Infinity }
      const to = view ? rf.screenToFlowPosition({ x: view.right, y: view.bottom }) : { x: Infinity, y: Infinity }
      const marginX = (to.x - from.x) / 2
      const marginY = (to.y - from.y) / 2
      const near = (r: Rect) =>
        r.x + r.width > from.x - marginX && r.x < to.x + marginX && r.y + r.height > from.y - marginY && r.y < to.y + marginY
      const still = all.filter((n) => !draggedIds.has(n.id) && !carried.has(n.id))
      const targets = still.map(drawnRect).filter(near).slice(0, MAX_TARGETS)
      const frames = still.filter((n) => n.data.type === 'frame').map((n) => ({ id: n.id, ...drawnRect(n) }))
      const sizes = new Map(
        dragged.map((n) => {
          const { width, height } = drawnRect(n)
          return [n.id, { width, height }]
        }),
      )
      drag.current = { dragged: draggedIds, sizes, carried, frameStarts, targets, frames, last: new Map() }
    },
    [rf, container, nodesRef, setInteracting, drawnRect],
  )

  const stopDrag = useCallback(() => {
    const d = drag.current
    drag.current = null
    setGuides([])
    setDropFrameId(null)
    if (!d) return
    const positions = d.last
    commit(nodesRef.current.map((n) => (positions.has(n.id) ? { ...n, position: positions.get(n.id)! } : n)))
    settle([...d.dragged])
  }, [commit, nodesRef, settle])

  /** The positions React Flow wants to show while dragging, snapped, plus the items carried by dragged frames */
  const duringDrag = useCallback(
    (changes: NodeChange<BoardFlowNode>[], d: Drag): NodeChange<BoardFlowNode>[] => {
      const positions = new Map<string, Point>()
      let dragging: boolean | undefined
      for (const c of changes) {
        if (c.type === 'position' && c.position && d.dragged.has(c.id)) {
          positions.set(c.id, c.position)
          dragging = c.dragging
        }
      }
      if (!positions.size) return changes
      const raw = bounds([...positions].map(([id, p]) => ({ ...p, ...d.sizes.get(id)! })))
      const threshold = (isTouchScreen() ? SNAP_DISTANCE_TOUCH : SNAP_DISTANCE) / rf.getZoom()
      const snap = alt.current ? { dx: 0, dy: 0, guides: [] } : snapRect(raw, d.targets, threshold)
      const moved = new Map([...positions].map(([id, p]) => [id, { x: p.x + snap.dx, y: p.y + snap.dy }]))
      const carried: NodeChange<BoardFlowNode>[] = []
      for (const [id, { frame, start }] of d.carried) {
        const from = d.frameStarts.get(frame)!
        const to = moved.get(frame) ?? from
        const position = { x: start.x + to.x - from.x, y: start.y + to.y - from.y }
        moved.set(id, position)
        carried.push({ type: 'position', id, position, dragging })
      }
      d.last = moved
      setGuides(snap.guides)
      setDropFrameId(dropFrame({ ...raw, x: raw.x + snap.dx, y: raw.y + snap.dy }, d.frames)?.id ?? null)
      // A drag that React Flow ends without saying so (it was cancelled) still ends here
      if (dragging === false) window.setTimeout(() => drag.current === d && stopDrag(), 0)
      return [
        ...changes.map((c) => (c.type === 'position' && d.dragged.has(c.id) && moved.has(c.id) ? { ...c, position: moved.get(c.id)! } : c)),
        ...carried,
      ]
    },
    [rf, stopDrag],
  )

  const onNodesChange = useCallback(
    (changes: NodeChange<BoardFlowNode>[]) => {
      const d = drag.current
      if (d) {
        const shown = duringDrag(changes, d)
        setNodes((ns) => applyNodeChanges(shown, ns))
        return
      }
      // Arrow keys: React Flow moves the selected items, never ends a drag for it, and frames don't take their items.
      // Moves are saved once the keys rest (and held-down keys are one undo step).
      const nudged = changes.filter((c): c is Extract<typeof c, { type: 'position' }> => c.type === 'position' && !!c.position && c.dragging === false)
      if (nudged.length) {
        const before = nodesRef.current
        const moves = carryAlong(before.map(toItem), new Map(nudged.map((c) => [c.id, c.position!])))
        const next = applyNodeChanges(changes, before).map((n) => (moves.has(n.id) ? { ...n, position: moves.get(n.id)! } : n))
        commit(next, { merge: `nudge:${nudged.map((c) => c.id).sort().join(',')}`, save: 'soon' })
        return
      }
      setNodes((ns) => applyNodeChanges(changes, ns))
    },
    [duringDrag, setNodes, nodesRef, commit],
  )

  return { onNodesChange, startDrag, stopDrag, guides, dropFrameId }
}
