import { useEffect, type RefObject } from 'react'

/**
 * Puts the cursor at the end of a board item's text field once it is being edited. A node that was just added stays
 * visibility:hidden until React Flow has measured it, and focus() does nothing on a hidden element: so this tries
 * again on the next frames.
 */
export function useFocusWhenEditing(field: RefObject<HTMLTextAreaElement | null>, editing: boolean) {
  useEffect(() => {
    if (!editing) return
    let frame = 0
    let tries = 0
    const focusField = () => {
      const el = field.current
      if (!el) return
      el.focus()
      if (document.activeElement !== el && tries++ < 30) frame = requestAnimationFrame(focusField)
      else el.setSelectionRange(el.value.length, el.value.length)
    }
    focusField()
    return () => cancelAnimationFrame(frame)
  }, [editing, field])
}
