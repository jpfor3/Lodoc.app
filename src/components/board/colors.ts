import { BOARD_COLORS, type BoardColor } from '@/db/schema'

/** What each board colour is called (in pickers and for screen readers) */
export const BOARD_COLOR_NAMES: Record<BoardColor, string> = {
  butter: 'Yellow',
  peach: 'Orange',
  rose: 'Pink',
  lilac: 'Purple',
  sky: 'Blue',
  mint: 'Green',
}

/** The colour's paper (fill), as a CSS value: the pastel of the app's palette, light or dark with the theme */
export const boardFill = (color: BoardColor) => `var(--c-${color}-soft)`

export { BOARD_COLORS }
export type { BoardColor }
