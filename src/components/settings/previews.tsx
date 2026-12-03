import { useTheme } from 'next-themes'
import type { CSSProperties, ReactNode } from 'react'
import { Buddy } from '@/components/Buddy'
import { useRootData } from '@/hooks/useRootData'
import type { Style } from '@/lib/appearance'
import { cn } from '@/lib/utils'

// Small drawings for the picture tiles of Settings. They take their colors from the tokens, so tint, contrast and
// corners show in them as they do in the app.

/** A tiny window: a sidebar strip and a page with a few lines. Inside a [data-look] it shows that look's colors. */
function MiniWindow({ floating = false, className }: { floating?: boolean; className?: string }) {
  return (
    <span className={cn('flex size-full bg-background text-foreground', className)}>
      <span
        className={cn(
          'flex w-[30%] shrink-0 flex-col gap-1 bg-sidebar p-1.5',
          floating ? 'm-1 rounded-[calc(var(--radius)*0.5)] border shadow-xs' : 'border-r',
        )}
      >
        <span className="h-1 w-3/4 rounded-full bg-foreground/35" />
        <span className="h-1 w-1/2 rounded-full bg-foreground/20" />
        <span className="h-1 w-2/3 rounded-full bg-foreground/20" />
        <span className="mt-auto h-1 w-1/2 rounded-full bg-foreground/20" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 p-2">
        <span className="h-1.5 w-1/2 rounded-full bg-foreground/70" />
        <span className="mt-0.5 h-1 w-full rounded-full bg-foreground/20" />
        <span className="h-1 w-5/6 rounded-full bg-foreground/20" />
        <span className="h-1 w-2/3 rounded-full bg-foreground/20" />
      </span>
    </span>
  )
}

/**
 * Light, dark or both halves (System), in the tint chosen now: a [data-look] carries the tint and contrast of
 * <html> into the drawing, with its own light or dark (tokens.css)
 */
export function ModePreview({ mode }: { mode: 'light' | 'dark' | 'system' }) {
  const tint = useRootData('tint') ?? 'neutral'
  const contrast = useRootData('contrast')
  const look = (dark: boolean, style?: CSSProperties) => (
    <span
      data-look
      data-tint={tint}
      data-contrast={contrast}
      className={cn('absolute inset-0 block', dark && 'dark')}
      style={style}
    >
      <MiniWindow />
    </span>
  )
  return (
    <span className="relative block size-full">
      {mode !== 'dark' && look(false)}
      {mode === 'dark' && look(true)}
      {/* System: the right half in dark */}
      {mode === 'system' && look(true, { clipPath: 'inset(0 0 0 50%)' })}
    </span>
  )
}

/**
 * A style in a tiny window, in the tint, contrast and light or dark of <html>: the page with a title, a line and a
 * primary button. Friendly with its brand colour, rounder shapes and a buddy; Tactile on one surface, its sidebar
 * and card raised, the open row and the field pressed in.
 */
export function StylePreview({ style }: { style: Style }) {
  const tint = useRootData('tint') ?? 'neutral'
  const contrast = useRootData('contrast')
  const dark = useTheme().resolvedTheme === 'dark'
  const friendly = style === 'friendly'
  // Tactile's depth, unless high contrast keeps the lines
  const tactile = style === 'tactile' && contrast !== 'high'
  return (
    <span
      data-look
      data-style={style}
      data-tint={tint}
      data-contrast={contrast}
      className={cn('absolute inset-0 flex bg-background text-foreground', dark && 'dark')}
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

/** The window with the sidebar attached to its edge, or floating with a gap around it */
export function SidebarPreview({ floating }: { floating: boolean }) {
  return <MiniWindow floating={floating} />
}

/** "Aa" in the font, and two lines */
export function FontPreview({ font }: { font: 'sans' | 'serif' }) {
  return (
    <span className="flex size-full flex-col justify-center gap-1.5 bg-background px-3" data-font-sample={font}>
      <span className="text-2xl leading-none font-semibold tracking-tight">Aa</span>
      <span className="h-1 w-3/4 rounded-full bg-foreground/22" />
      <span className="h-1 w-1/2 rounded-full bg-foreground/22" />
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
