import { useTheme } from 'next-themes'
import type { CSSProperties, ReactNode } from 'react'
import { Buddy } from '@/components/Buddy'
import { useRootData } from '@/hooks/useRootData'
import { TINTS, type Appearance, type Style, type Tint } from '@/lib/appearance'
import { cn } from '@/lib/utils'

// Small drawings for Settings: the styles' tiles and the papers', and the little signs in its bars. They take their
// colors from the tokens, so tint, contrast and corners show in them as they do in the app.

/**
 * A style in a tiny window, in the contrast and light or dark of <html> and the tint it would have when chosen (it
 * brings its own, lib/appearance.ts withStyle): the page with a title, a line and a primary button. Friendly with its brand colour, rounder shapes and a buddy; Tactile on one surface, its sidebar
 * and card raised, the open row and the field pressed in.
 */
export function StylePreview({ style, tint, colorOn = 'both' }: { style: Style; tint: Tint; colorOn?: Appearance['colorOn'] }) {
  const contrast = useRootData('contrast')
  const dark = useTheme().resolvedTheme === 'dark'
  const hue = TINTS.find((t) => t.id === tint) ?? TINTS[0]
  const friendly = style === 'friendly'
  // Tactile's depth, unless high contrast keeps the lines
  const tactile = style === 'tactile' && contrast !== 'high'
  return (
    <span
      data-look
      data-style={style}
      data-tint={tint}
      // Where the tint shows, as it would in the app (tokens.css)
      data-tint-surfaces={colorOn !== 'accent'}
      data-accent={colorOn !== 'background' && tint !== 'neutral'}
      data-contrast={contrast}
      className={cn('absolute inset-0 flex bg-background text-foreground', dark && 'dark')}
      style={{ '--tint-h': hue.hue, '--tint-c': hue.chroma } as CSSProperties}
    >
      <span
        className={cn('flex w-[30%] shrink-0 flex-col gap-1 bg-sidebar p-1.5', tactile ? 'my-1.5 ml-1.5 rounded-md' : 'border-r')}
        style={tactile ? { boxShadow: 'var(--raise-sm)' } : undefined}
      >
        <span className="h-1 w-3/4 rounded-full bg-foreground/35" />
        <span
          className={cn('h-2.5 w-full rounded-full', friendly ? 'bg-brand-container' : tactile ? 'bg-background' : 'bg-sidebar-accent')}
          style={tactile ? { boxShadow: 'var(--press)' } : undefined}
        />
        <span className="h-1 w-2/3 rounded-full bg-foreground/20" />
      </span>
      <span className="relative flex min-w-0 flex-1 flex-col gap-1 p-2">
        <span className="h-1.5 w-1/2 rounded-full bg-foreground/70" />
        <span className="mt-0.5 h-1 w-full rounded-full bg-foreground/20" />
        <span className="h-1 w-2/3 rounded-full bg-foreground/20" />
        {tactile && <span className="mt-1 h-3.5 w-3/4 rounded-md bg-background" style={{ boxShadow: 'var(--raise-sm)' }} />}
        <span
          className={cn('mt-auto h-3 w-9 bg-primary', friendly || style === 'tactile' ? 'rounded-full' : 'rounded-[3px]')}
          style={tactile ? { boxShadow: 'var(--raise-sm)' } : undefined}
        />
        {friendly && <Buddy shape="arch" color="butter" face="glad" className="absolute right-1.5 bottom-1 size-6" />}
      </span>
    </span>
  )
}

/** A window outline with its sidebar against the edge or floating inside it, for the Sidebar bar */
export function SidebarGlyph({ floating }: { floating: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round">
      <rect x="1.5" y="2.5" width="13" height="11" rx="2" />
      {floating ? <rect x="3.5" y="4.5" width="3.5" height="7" rx="1" /> : <path d="M6 2.5v11" />}
    </svg>
  )
}

/** "Ag" in a font, for the Font bar */
export function FontSample({ font }: { font: 'sans' | 'serif' }) {
  return (
    <span data-font-sample={font} className="text-[15px] leading-none font-semibold">
      Ag
    </span>
  )
}

/** The paper itself, with two lines of text on it */
export function TexturePreview({ texture }: { texture: string }) {
  return (
    <span data-texture-sample={texture} className="flex size-full flex-col justify-end gap-1 bg-background p-2.5">
      <span className="h-1 w-3/4 rounded-full bg-foreground/25" />
      <span className="h-1 w-1/2 rounded-full bg-foreground/25" />
    </span>
  )
}

/** "Aa" at a size, for the text sizes */
export function SizeSample({ px, children = 'Aa' }: { px: number; children?: ReactNode }) {
  return (
    <span className="font-page leading-none font-medium" style={{ fontSize: px }}>
      {children}
    </span>
  )
}
