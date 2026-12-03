import { useCallback, useEffect, useRef, type RefObject } from 'react'

/** How long a finger rests before it counts as a long press, and how far it may wander meanwhile */
const HOLD_MS = 500
const SLOP = 8
/** Phones also send their own context menu event around a long press: ignored for this long after ours */
const NATIVE_MENU_GRACE = 800

/**
 * A long press with one finger on the board (touch only; a mouse has its right button). Moving, a second finger or
 * lifting it first cancels it, so panning, pinching and dragging work as before. Returns a check for the phone's own
 * context menu event that follows a long press, which should then do nothing.
 */
export function useLongPress(container: RefObject<HTMLElement | null>, onLongPress: (x: number, y: number, target: Element) => void) {
  const callback = useRef(onLongPress)
  useEffect(() => {
    callback.current = onLongPress
  })
  const last = useRef(0)

  useEffect(() => {
    const el = container.current
    if (!el) return
    const pointers = new Set<number>()
    let timer: number | undefined
    let start: { x: number; y: number; target: Element } | null = null
    const cancel = () => {
      window.clearTimeout(timer)
      start = null
    }
    const down = (e: PointerEvent) => {
      pointers.add(e.pointerId)
      if (e.pointerType !== 'touch' || pointers.size > 1) return cancel()
      start = { x: e.clientX, y: e.clientY, target: e.target as Element }
      timer = window.setTimeout(() => {
        if (!start) return
        last.current = Date.now()
        callback.current(start.x, start.y, start.target)
        start = null
      }, HOLD_MS)
    }
    const move = (e: PointerEvent) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > SLOP) cancel()
    }
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      cancel()
    }
    el.addEventListener('pointerdown', down, { capture: true })
    el.addEventListener('pointermove', move, { capture: true, passive: true })
    el.addEventListener('pointerup', up, { capture: true })
    el.addEventListener('pointercancel', up, { capture: true })
    return () => {
      cancel()
      el.removeEventListener('pointerdown', down, { capture: true })
      el.removeEventListener('pointermove', move, { capture: true })
      el.removeEventListener('pointerup', up, { capture: true })
      el.removeEventListener('pointercancel', up, { capture: true })
    }
  }, [container])

  return useCallback(() => Date.now() - last.current < NATIVE_MENU_GRACE, [])
}
