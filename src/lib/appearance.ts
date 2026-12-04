import { z } from 'zod'
import { showPaperTexture } from './paper-texture'
import {
  RADIUS_PRESETS,
  STYLE_IDS,
  STYLES,
  styleOf,
  TEXTURE_IDS,
  TEXTURE_STRENGTH_DEFAULT,
  textureIn,
  texturesFor,
  TINTS,
  type Style,
  type Tint,
} from './appearance-options'

export * from './appearance-options'

// Appearance settings: one object, remembered in this browser and applied to <html> as data attributes
// and CSS variables. index.css turns them into the look (tinted surfaces, gradient, floating sidebar, grain).

/**
 * Text size: a scale for all of Lodoc (menus, sidebar, buttons, notes and boards), set as the root font size, so
 * everything measured in rem grows with it, like zooming the page. Larger is there for reading comfort.
 */
export const TEXT_SIZES = { s: 0.9375, m: 1, l: 1.125, xl: 1.25 } as const
export type TextSize = keyof typeof TEXT_SIZES
export const TEXT_SIZE_NAMES: Record<TextSize, string> = { s: 'Small', m: 'Default', l: 'Large', xl: 'Larger' }
/**
 * The desktop layout: wide enough for the sidebar beside the page, and tall enough too unless there is a mouse. Below
 * it (phones, and a phone held sideways) the sidebar lies over the page, so it stays connected there. The same query
 * as the wide and narrow variants in index.css.
 */
export const WIDE_SCREEN = '(min-width: 48rem) and (min-height: 32rem), (min-width: 48rem) and (pointer: fine)'

const schema = z.object({
  /** Friendly, Tactile or Quiet (appearance-options.ts); looks saved before there was a choice: parseAppearance */
  style: z.enum(STYLE_IDS).catch(STYLES[0].id),
  /** The first style's tint, corners and colorOn are the defaults; another style brings its own (withStyle) */
  tint: z.enum(TINTS.map((t) => t.id) as [Tint, ...Tint[]]).catch(STYLES[0].defaults.tint),
  /** A soft wash of colour from the top (Friendly: pastels; Quiet: the tint from the top left). On for new looks */
  gradient: z.boolean().catch(true),
  /**
   * Where a tint's colour shows: on the surfaces, in the accent (buttons, what is chosen, focus rings), or both. The
   * text keeps its own colour. Neutral has no colour to show. It used to be tintOn, with the text in place of the accent: migrate
   */
  colorOn: z.enum(['background', 'accent', 'both']).catch('both'),
  pageFont: z.enum(['sans', 'serif']).catch('sans'),
  textSize: z.enum(Object.keys(TEXT_SIZES) as [TextSize, ...TextSize[]]).catch('m'),
  sidebar: z.enum(['connected', 'floating']).catch('connected'),
  corners: z.enum(['sharp', 'rounded', 'round']).catch(STYLES[0].defaults.corners),
  /** Grain and Linen were page textures until they were replaced; saved ones fall back to none */
  texture: z.enum(TEXTURE_IDS).catch('none'),
  textureStrength: z.number().int().min(0).max(100).catch(TEXTURE_STRENGTH_DEFAULT),
  /** Grain on the interface (sidebar, menus, panels), separate from the page texture */
  uiGrain: z.boolean().catch(false),
  uiGrainStrength: z.number().int().min(0).max(100).catch(TEXTURE_STRENGTH_DEFAULT),
  /** System follows prefers-contrast; "more" is high contrast */
  contrast: z.enum(['system', 'more', 'standard']).catch('system'),
  /** System follows prefers-reduced-motion; "full" animates even when the system asks for less */
  motion: z.enum(['system', 'reduce', 'full']).catch('system'),
})

/**
 * Earlier versions stored a free corner radius (px), a grain on/off switch (its texture no longer exists), a text
 * color of neutral, the tint's or one of its own, later a Tinted text switch (then tintOn: text in the tint's colour
 * meant the surfaces and the text), and then tintOn: the tint on the background, the text or both. The text is no
 * longer tinted; the accent is. Friendly's and Tactile's buttons always took the tint, so for them Background meant
 * what Both means now.
 */
function migrate(saved: Record<string, unknown>): Record<string, unknown> {
  const out = { ...saved }
  if (typeof saved.radius === 'number' && !('corners' in saved))
    out.corners = saved.radius <= 4 ? 'sharp' : saved.radius <= 12 ? 'rounded' : 'round'
  if (typeof saved.textColor === 'string' && !('tintedText' in saved)) out.tintedText = saved.textColor !== 'neutral'
  if (typeof out.tintedText === 'boolean' && !('tintOn' in saved)) out.tintOn = out.tintedText ? 'both' : 'background'
  // Sand became Orange, Tactile's own tint; Tactile's Neutral signalled in orange before that, so a look from then keeps it
  if (out.tint === 'sand') out.tint = 'orange'
  if (saved.style === 'tactile' && out.tint === 'neutral' && !('colorOn' in saved)) out.tint = 'orange'
  if (typeof out.tintOn === 'string' && !('colorOn' in saved))
    out.colorOn = out.tintOn === 'text' ? 'accent' : out.tintOn === 'background' && saved.style === 'quiet' ? 'background' : 'both'
  delete out.radius
  delete out.grain
  delete out.textColor
  delete out.textTint
  delete out.tintedText
  delete out.tintOn
  return out
}

export type Appearance = z.infer<typeof schema>
export const DEFAULT_APPEARANCE: Appearance = schema.parse({})

/** The defaults in a style: its own tint and corners, everything else as for any style */
export function defaultsFor(style: Style): Appearance {
  return { ...DEFAULT_APPEARANCE, ...styleOf(style).defaults, style }
}

/**
 * Another style, with its own theme: its tint, corners, where the tint shows and the page texture (Tactile: the
 * accent only, on a plain housing). Each style starts
 * as the look it was made to be; changing those afterwards is up to the user (until the next switch)
 */
export function withStyle(a: Appearance, style: Style): Appearance {
  return { ...a, ...styleOf(style).defaults, style }
}

/** Back to the defaults for some settings, in the style they end up in (a reset of the style itself brings its tint and corners along) */
export function resetKeys(a: Appearance, keys: readonly (keyof Appearance)[]): Appearance {
  const next = keys.includes('style') ? withStyle(a, DEFAULT_APPEARANCE.style) : a
  const target = defaultsFor(next.style)
  return { ...next, ...Object.fromEntries(keys.map((k) => [k, target[k]])) }
}

/** Which settings each panel of Settings › Appearance owns (for "Reset" per panel); Accessibility has its own section */
export const APPEARANCE_SECTIONS = {
  theme: ['style', 'tint', 'colorOn'],
  text: ['textSize', 'pageFont'],
  background: ['gradient', 'texture', 'textureStrength'],
  interface: ['sidebar', 'corners', 'uiGrain', 'uiGrainStrength'],
  accessibility: ['contrast', 'motion'],
} as const satisfies Record<string, readonly (keyof Appearance)[]>

/** Where the settings are kept; the website (site/) reads Contrast and Motion from it */
export const APPEARANCE_KEY = 'localnotes:appearance'
/** The page font used to live in its own key (with a "mono" option that no longer exists) */
const OLD_FONT_KEY = 'localnotes:pageFont'

/**
 * Settings as saved (here or in a backup file), including older forms; unknown or bad values become defaults. Looks
 * from before there were styles were Quiet's: they become Friendly, with its tint and corners where they had the
 * old defaults (withStyle).
 */
export function parseAppearance(saved: Record<string, unknown>): Appearance {
  const parsed = schema.parse(migrate(saved))
  return 'style' in saved ? parsed : withStyle({ ...parsed, style: 'quiet' }, 'friendly')
}

export function readAppearance(): Appearance {
  try {
    const saved = JSON.parse(localStorage.getItem(APPEARANCE_KEY) ?? 'null') as Record<string, unknown> | null
    if (saved) return parseAppearance(saved)
    const oldFont = localStorage.getItem(OLD_FONT_KEY)
    return { ...DEFAULT_APPEARANCE, pageFont: oldFont === 'serif' ? 'serif' : 'sans' }
  } catch {
    return DEFAULT_APPEARANCE
  }
}

export function saveAppearance(settings: Appearance) {
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(settings))
    localStorage.removeItem(OLD_FONT_KEY)
  } catch {
    // per-browser convenience only
  }
}

const MORE_CONTRAST = '(prefers-contrast: more)'
const LESS_MOTION = '(prefers-reduced-motion: reduce)'

let applied: Appearance | null = null

export function applyAppearance(a: Appearance) {
  const root = document.documentElement
  // Follow the window across the wide/narrow line (the floating sidebar only applies on wide screens), and the
  // system's contrast and motion settings for "System"
  if (!applied)
    for (const query of [WIDE_SCREEN, MORE_CONTRAST, LESS_MOTION])
      window.matchMedia(query).addEventListener('change', () => applied && applyAppearance(applied))
  applied = a
  const system = (query: string) => window.matchMedia(query).matches
  const high = a.contrast === 'system' ? system(MORE_CONTRAST) : a.contrast === 'more'
  root.dataset.contrast = high ? 'high' : 'standard'
  root.dataset.motion = (a.motion === 'system' ? system(LESS_MOTION) : a.motion === 'reduce') ? 'reduce' : 'full'
  // High contrast: no gradient behind the text, and textures and grain at less than half their strength. A style
  // may leave the gradient out too (Tactile).
  const textureScale = high ? 0.4 : 1
  root.dataset.style = a.style
  root.dataset.pageFont = a.pageFont
  root.dataset.tint = a.tint
  root.dataset.gradient = String(a.gradient && !high && styleOf(a.style).gradient)
  root.dataset.sidebar = a.sidebar === 'floating' && window.matchMedia(WIDE_SCREEN).matches ? 'floating' : 'connected'
  // A texture of another style (Shapes outside Friendly) stays chosen but isn't shown
  const texture = textureIn(a.texture, a.style)
  root.dataset.texture = texture
  // The paper textures are rendered by a shader on first use; until then (or without WebGL) index.css shows a stand-in
  if (texture === 'paper' || texture === 'laid') showPaperTexture(texture)
  root.style.setProperty('--texture-strength', String((a.textureStrength / TEXTURE_STRENGTH_DEFAULT) * textureScale))
  root.dataset.uiGrain = String(a.uiGrain)
  root.style.setProperty('--ui-grain-strength', String((a.uiGrainStrength / TEXTURE_STRENGTH_DEFAULT) * textureScale))
  const tint = TINTS.find((t) => t.id === a.tint) ?? TINTS[0]
  root.style.setProperty('--tint-h', String(tint.hue))
  root.style.setProperty('--tint-c', String(tint.chroma))
  // Where the tint shows: the surfaces (tokens.css skips them with data-tint-surfaces="false") and/or the accent
  // (data-accent="false": the style's own neutral one). Neutral has no colour, so it is plain either way.
  root.dataset.tintSurfaces = String(a.colorOn !== 'accent')
  root.dataset.accent = String(a.colorOn !== 'background' && a.tint !== 'neutral')
  const corners = RADIUS_PRESETS.find((p) => p.id === a.corners) ?? RADIUS_PRESETS[1]
  root.style.setProperty('--radius', `${corners.px / 16}rem`)
  // Text size scales everything in rem (index.css: html font-size), notes included
  root.style.setProperty('--ui-scale', String(TEXT_SIZES[a.textSize]))
}

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

/**
 * A random look for "Randomize": style, colors, fonts, texture and interface shape. Text size, generated covers,
 * strengths, contrast, motion and the light/dark mode stay as they are, since those are about reading comfort,
 * not style.
 */
export function randomAppearance(current: Appearance): Appearance {
  for (;;) {
    const tint = pick(TINTS).id
    const style = pick(STYLES).id
    const next: Appearance = {
      ...current,
      style,
      tint,
      gradient: Math.random() < 0.5,
      // The tint on both stays the most common
      colorOn: pick(['both', 'both', 'both', 'background', 'accent'] as const),
      pageFont: pick(['sans', 'serif'] as const),
      texture: pick(texturesFor(style)).id,
      sidebar: pick(['connected', 'floating'] as const),
      corners: pick(RADIUS_PRESETS).id,
      uiGrain: Math.random() < 0.3,
    }
    const keys = Object.keys(next) as (keyof Appearance)[]
    if (keys.some((k) => next[k] !== current[k])) return next
  }
}
