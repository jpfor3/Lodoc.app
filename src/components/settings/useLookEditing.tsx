import { Dices, RotateCcw } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  getAppearance,
  resetAppearance,
  resetAppearanceKeys,
  updateAppearance,
  useAppearance,
} from '@/hooks/useAppearance'
import { crossfade, playOnce } from '@/lib/joy'
import { APPEARANCE_SECTIONS, randomAppearance, resetKeys, type Appearance } from '@/lib/appearance'

/** The look's own groups (lib/appearance.ts); contrast and motion are in Accessibility */
type Group = 'theme' | 'pages' | 'interface'

/**
 * What Appearance and Pages share: changing a setting, resetting a group, and Randomize and Reset all with an Undo
 * beside them until the next change. Light or dark is next-themes' own, so it is kept beside the rest.
 */
export function useLookEditing() {
  const a = useAppearance()
  const { theme, setTheme } = useTheme()
  // After "Reset all" or "Randomize": what to bring back with Undo
  const [undo, setUndo] = useState<{ appearance: Appearance; theme: string | undefined; status: string } | null>(null)

  const change = (patch: Partial<Appearance>) => {
    updateAppearance(patch)
    setUndo(null)
  }
  const choose =
    <K extends keyof Appearance>(key: K) =>
    (value: Appearance[K]) =>
      change({ [key]: value } as Partial<Appearance>)
  const setMode = (mode: string) => {
    setTheme(mode)
    setUndo(null)
  }

  /**
   * A panel's Reset, only while its settings differ from the defaults: a group of lib/appearance.ts, or a part of one
   * (Pages has Text and Paper). The theme group includes light or dark.
   */
  const resetFor = (group: Group, keys: readonly (keyof Appearance)[] = APPEARANCE_SECTIONS[group]) => {
    const withMode = group === 'theme'
    // The defaults in the style (Quiet's corners are its own), or for a reset of the style, the first style's
    const target = resetKeys(a, keys)
    const isDefault = keys.every((k) => a[k] === target[k]) && (!withMode || theme === 'system')
    if (isDefault) return undefined
    return () => {
      resetAppearanceKeys(keys)
      if (withMode) setTheme('system')
      setUndo(null)
    }
  }

  const resetAll = () => {
    const before = getAppearance()
    const beforeTheme = theme
    resetAppearance()
    setTheme('system')
    setUndo({ appearance: before, theme: beforeTheme, status: 'Back to defaults' })
  }
  const randomize = (e: React.MouseEvent<HTMLButtonElement>) => {
    const before = getAppearance()
    // The dice roll, and the new look fades in
    const dice = e.currentTarget.querySelector('svg')
    if (dice) playOnce(dice, 'joy-roll')
    crossfade(() => updateAppearance(randomAppearance(before)))
    // Undo keeps the look from before the first of several rolls in a row
    setUndo((u) => (u?.status === 'Randomized' ? u : { appearance: before, theme, status: 'Randomized' }))
  }
  const undoReset = () => {
    if (!undo) return
    updateAppearance(undo.appearance)
    if (undo.theme) setTheme(undo.theme)
    setUndo(null)
  }

  // Undo, beside the action it takes back
  const undoFor = (status: string) =>
    undo?.status === status && (
      <span className="mr-2 flex items-center gap-1 text-xs text-muted-foreground" role="status">
        {status}
        <Button variant="outline" size="xs" onClick={undoReset}>
          Undo
        </Button>
      </span>
    )

  /** Randomize and Reset all, each with its Undo beside it, at the end of the section */
  const actions = (
    <>
      <Button variant="ghost" size="sm" className="-ml-2.5" onClick={randomize}>
        <Dices /> Randomize
      </Button>
      {undoFor('Randomized')}
      <Button variant="ghost" size="sm" onClick={resetAll}>
        <RotateCcw /> Reset all
      </Button>
      {undoFor('Back to defaults')}
    </>
  )

  return { a, theme, setMode, change, choose, resetFor, actions }
}
