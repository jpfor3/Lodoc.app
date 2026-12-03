import { useReactFlow } from '@xyflow/react'
import { useCallback, useRef } from 'react'
import { motionMs, reducedMotion } from '@/lib/joy'
import { FIT_PADDING } from './board-context'
import type { BoardFlowNode } from './flow'
import { tidyLayout } from './tidy'
import type { BoardDocument } from './use-board-document'

/** Where an item goes (frames also get a size) */
type Move = { x: number; y: number; width?: number; height?: number }

/**
 * "Tidy up": every item in neat rows, without overlaps (see tidy.ts). The items glide to their places, then the
 * result is saved as one step, so Ctrl+Z puts everything back. Quietly, without a message: the change is right there
 * to see.
 */
export function useTidy(doc: BoardDocument) {
  const rf = useReactFlow()
  const { nodesRef, setNodes, setInteracting, commit } = doc
  /** Ends a running glide at once (an undo during it shouldn't wait for it) */
  const finish = useRef<(() => void) | null>(null)

  const moveTo = useCallback(
    (boxes: Map<string, Move>) => {
      const from = nodesRef.current
      const target = from.map((n) => {
        const box = boxes.get(n.id)
        if (!box) return n
        return { ...n, position: { x: box.x, y: box.y }, ...(box.width !== undefined ? { width: box.width, height: box.height } : {}) }
      })
      let done = false
      const end = () => {
        if (done) return
        done = true
        finish.current = null
        commit(target)
        void rf.fitView({ padding: FIT_PADDING, maxZoom: 1, duration: motionMs(300) })
      }
      if (reducedMotion()) return end()
      setInteracting(true)
      finish.current = end
      const DURATION = 320
      const start = performance.now()
      const step = (now: number) => {
        if (done) return
        const t = Math.min(1, (now - start) / DURATION)
        const k = 1 - (1 - t) ** 3 // ease out
        const mix = (a: number, b: number) => a + (b - a) * k
        setNodes(
          from.map((n, i) => {
            const to = target[i]
            if (to === n) return n
            return {
              ...n,
              position: { x: mix(n.position.x, to.position.x), y: mix(n.position.y, to.position.y) },
              ...(to.width !== n.width ? { width: mix(n.width ?? to.width!, to.width!), height: mix(n.height ?? to.height!, to.height!) } : {}),
            }
          }),
        )
        if (t < 1) requestAnimationFrame(step)
        else end()
      }
      requestAnimationFrame(step)
    },
    [commit, rf, nodesRef, setNodes, setInteracting],
  )

  const tidyUp = useCallback(() => {
    const before = nodesRef.current
    if (before.length < 2) return
    const size = (n: BoardFlowNode) => {
      // What is drawn: a text item grows past its set height with its text
      const measured = rf.getInternalNode(n.id)?.measured
      return { width: measured?.width ?? n.width ?? n.data.width, height: measured?.height ?? n.height ?? n.data.height }
    }
    const boxes = tidyLayout(
      before.map((n) => ({ id: n.id, frame: n.data.type === 'frame', x: n.position.x, y: n.position.y, ...size(n) })),
    )
    // Only frames change size; everything else keeps its own
    const frames = new Set(before.filter((n) => n.data.type === 'frame').map((n) => n.id))
    moveTo(new Map<string, Move>([...boxes].map(([id, box]) => [id, frames.has(id) ? box : { x: box.x, y: box.y }])))
  }, [rf, moveTo, nodesRef])

  /** Finishes a running tidy-up at once; true if one was running */
  const finishTidy = useCallback(() => {
    if (!finish.current) return false
    finish.current()
    return true
  }, [])

  return { tidyUp, finishTidy }
}
