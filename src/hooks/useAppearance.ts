import { useSyncExternalStore } from 'react'
import { applyAppearance, DEFAULT_APPEARANCE, readAppearance, resetKeys, saveAppearance, withStyle, type Appearance } from '@/lib/appearance'

// A tiny shared store: the panel, the sidebar button and anything else read the same settings.
let current: Appearance = readAppearance()
const listeners = new Set<() => void>()

function set(next: Appearance, save = true) {
  current = next
  applyAppearance(next)
  if (save) saveAppearance(next)
  listeners.forEach((l) => l())
}

/** A change; another style brings its own tint and corners where they are still the old style's (withStyle) */
const changed = (patch: Partial<Appearance>) => ({
  ...(patch.style && patch.style !== current.style ? withStyle(current, patch.style) : current),
  ...patch,
})
export const updateAppearance = (patch: Partial<Appearance>) => set(changed(patch))
/** Shows a look without keeping it (the components page): the app's saved settings stay as they are */
export const previewAppearance = (patch: Partial<Appearance>) => set(changed(patch), false)
/** Back to the default look; contrast and motion (the Accessibility menu) stay as they are */
export const resetAppearance = () => set({ ...DEFAULT_APPEARANCE, contrast: current.contrast, motion: current.motion })
/** All settings at once, e.g. from a backup */
export const replaceAppearance = (next: Appearance) => set(next)
/** Back to the defaults for some settings only (one panel section), the style's own for its tint and corners */
export const resetAppearanceKeys = (keys: readonly (keyof Appearance)[]) => set(resetKeys(current, keys))
export const getAppearance = () => current

/** Applies the saved settings to <html>; called before the first render so nothing jumps. */
export const applySavedAppearance = () => applyAppearance(current)

export function useAppearance(): Appearance {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
