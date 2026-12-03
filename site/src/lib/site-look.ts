import { DEFAULT_APPEARANCE, RADIUS_PRESETS, TINTS, type Appearance } from '../../../src/lib/appearance'

/**
 * The website's own look: always Lodoc's default (Friendly, periwinkle, round corners, sans), with the top bar
 * floating. Only light or dark and the app's Contrast and Motion come from the reader (Base.astro, scripts/look.ts);
 * the other styles are shown in the appearance demo on the About page.
 */
export const SITE_LOOK: Appearance = { ...DEFAULT_APPEARANCE, sidebar: 'floating' }

const tint = TINTS.find((t) => t.id === SITE_LOOK.tint)!
const corners = RADIUS_PRESETS.find((r) => r.id === SITE_LOOK.corners)!

/** The same attributes and variables applyAppearance sets, written on <html> so the first paint has them */
export const siteLookAttributes = {
  'data-style': SITE_LOOK.style,
  'data-tint': tint.id,
  'data-accent': 'true',
  'data-page-font': SITE_LOOK.pageFont,
  'data-texture': 'none',
  'data-site-nav': 'floating',
  style: `--tint-h: ${tint.hue}; --tint-c: ${tint.chroma}; --radius: ${corners.px / 16}rem;`,
}
