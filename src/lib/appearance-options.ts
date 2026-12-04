// The choices in the Appearance panel (tints, textures, corners…), without anything else: the website's
// appearance demo uses them too (site/), so it offers exactly what the app does. lib/appearance.ts re-exports
// them along with the stored settings.

/**
 * Tints as oklch hue and chroma; index.css derives every surface color from --tint-h / --tint-c. Neutral is plain
 * grey in every style. Periwinkle is Friendly's own (STYLES), a touch paler than the others, so their
 * pages stay close to white.
 */
export const TINTS = [
  { id: 'neutral', name: 'Neutral', hue: 0, chroma: 0 },
  // A fuller swatch than the others: at their strength it reads as peach
  { id: 'orange', name: 'Orange', hue: 55, chroma: 0.02, swatchChroma: 0.14 },
  { id: 'rose', name: 'Rose', hue: 10, chroma: 0.018 },
  { id: 'sage', name: 'Sage', hue: 150, chroma: 0.018 },
  { id: 'sky', name: 'Sky', hue: 240, chroma: 0.018 },
  { id: 'periwinkle', name: 'Periwinkle', hue: 272, chroma: 0.012 },
  { id: 'lavender', name: 'Lavender', hue: 295, chroma: 0.02 },
] as const

export type Tint = (typeof TINTS)[number]['id']

/** The page background a tint produces (same numbers as the --background rules in index.css) */
export function tintColor(t: (typeof TINTS)[number], mode: 'light' | 'dark') {
  if (t.id === 'neutral') return mode === 'light' ? 'oklch(1 0 0)' : 'oklch(0.145 0 0)'
  return mode === 'light' ? `oklch(0.985 ${t.chroma} ${t.hue})` : `oklch(0.17 ${t.chroma * 0.8} ${t.hue})`
}

/**
 * A tint's swatch in Settings (and the components page): a fuller shade of its hue, since the page colors themselves
 * are too pale to tell apart at this size; Neutral is the plain page. Only the swatch: the page keeps the colors above.
 */
export function tintSwatchColor(t: (typeof TINTS)[number], mode: 'light' | 'dark') {
  if (t.id === 'neutral') return mode === 'light' ? 'oklch(1 0 0)' : 'oklch(0.32 0 0)'
  // The same strength for every hue, Periwinkle's paler page included
  return `oklch(${mode === 'dark' ? 0.55 : 0.78} ${'swatchChroma' in t ? t.swatchChroma : 0.095} ${t.hue})`
}

/**
 * The styles: Lodoc's character (shapes, depth, font and small touches). Each one's look lives in CSS under
 * [data-style='…'] (tokens.css, index.css); here what the code needs: names for Settings, and the tint and corners
 * a style starts with. Choosing a style brings them (withStyle in lib/appearance.ts); the user can change them after.
 * - Friendly (the default): a brand colour from the tint, pastel touches, buddies, Google Sans Flex.
 * - Tactile: like a well-made device: keys and slabs lit from above on a light grey housing, wells for fields and
 *   what is chosen, one signal colour (orange, its own tint).
 * - Quiet: the plain grey look, colour only where you add it.
 * `gradient: false`: the style doesn't show the Gradient (Tactile's shadows need a flat surface).
 */
export const STYLES = [
  { id: 'friendly', name: 'Friendly', hint: 'A little colour, rounder shapes', gradient: true, defaults: { tint: 'periwinkle', corners: 'round', colorOn: 'both', texture: 'none' } },
  { id: 'tactile', name: 'Tactile', hint: 'Keys and dials on a light housing, one signal colour', gradient: false, defaults: { tint: 'orange', corners: 'rounded', colorOn: 'accent', texture: 'none' } },
  { id: 'quiet', name: 'Quiet', hint: 'Greys only, colour where you add it', gradient: true, defaults: { tint: 'neutral', corners: 'rounded', colorOn: 'both', texture: 'none' } },
] as const satisfies readonly { id: string; name: string; hint: string; gradient: boolean; defaults: { tint: Tint; corners: Corners; colorOn: 'background' | 'accent' | 'both'; /** each style starts on a plain page */ texture: 'none' } }[]
export type Style = (typeof STYLES)[number]['id']
export const STYLE_IDS = STYLES.map((s) => s.id) as [Style, ...Style[]]

/** A style's entry (Friendly for anything unknown) */
export const styleOf = (style: string) => STYLES.find((s) => s.id === style) ?? STYLES[0]

export const RADIUS_PRESETS = [
  { id: 'sharp', name: 'Sharp', px: 0 },
  { id: 'rounded', name: 'Rounded', px: 10 },
  { id: 'round', name: 'Round', px: 14 },
] as const
export type Corners = (typeof RADIUS_PRESETS)[number]['id']

/** Page textures. `styles`: only offered (and shown) in these styles; Shapes belongs to Friendly's playfulness */
export const TEXTURES = [
  { id: 'none', name: 'None' },
  { id: 'paper', name: 'Paper' },
  { id: 'laid', name: 'Laid paper' },
  { id: 'dots', name: 'Dot grid' },
  { id: 'shapes', name: 'Shapes', styles: ['friendly'] },
] as const satisfies readonly { id: string; name: string; styles?: readonly Style[] }[]
export type Texture = (typeof TEXTURES)[number]['id']
export const TEXTURE_IDS = TEXTURES.map((t) => t.id) as [Texture, ...Texture[]]

/** The textures a style offers */
export const texturesFor = (style: Style) =>
  TEXTURES.filter((t) => !('styles' in t) || (t.styles as readonly Style[]).includes(style))

/** The texture a page shows in a style: one the style doesn't offer shows as none (the choice itself stays) */
export const textureIn = (texture: Texture, style: Style): Texture =>
  texturesFor(style).some((t) => t.id === texture) ? texture : 'none'
/** Texture strength in percent; 50 is each texture's tuned default, 100 twice as strong */
export const TEXTURE_STRENGTH_DEFAULT = 50
