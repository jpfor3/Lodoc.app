import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Tip } from '@/components/Tip'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { BOARD_COLORS, BOARD_COLOR_NAMES, boardFill, type BoardColor } from './colors'

/** The small floating bar over a selected item (or several): its buttons for that item */
export function BoardToolbar({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="toolbar" aria-label={label} className={cn('board-toolbar nodrag nopan flex items-center gap-0.5 rounded-lg border bg-popover p-1 shadow-md', className)}>
      {children}
    </div>
  )
}

/** An icon button in a board toolbar, with its name as a tooltip (and a toggle's state when `pressed` is given) */
export function ToolbarButton({
  label,
  icon: Icon,
  onClick,
  pressed,
  shortcut,
  children,
}: {
  label: string
  icon?: LucideIcon
  onClick: () => void
  pressed?: boolean
  shortcut?: string
  children?: ReactNode
}) {
  return (
    <Tip label={label} shortcut={shortcut}>
      <Button
        variant={pressed ? 'secondary' : 'ghost'}
        size="icon-xs"
        className="pointer-coarse:size-9"
        aria-label={label}
        aria-pressed={pressed}
        onClick={onClick}
      >
        {Icon ? <Icon /> : children}
      </Button>
    </Tip>
  )
}

export const ToolbarDivider = () => <div aria-hidden className="mx-0.5 w-px self-stretch bg-border" />

/**
 * The colours to pick from, as dots: one choice of several (a radio group, arrow keys move between them). With
 * `none`, the first dot is "No colour".
 */
export function ColorSwatches({
  value,
  onChange,
  none = false,
}: {
  value: BoardColor | undefined
  onChange: (color: BoardColor | undefined) => void
  none?: boolean
}) {
  const options: (BoardColor | undefined)[] = none ? [undefined, ...BOARD_COLORS] : [...BOARD_COLORS]
  const index = Math.max(0, options.indexOf(value))
  return (
    <div
      role="radiogroup"
      aria-label="Colour"
      className="flex items-center gap-0.5"
      onKeyDown={(e) => {
        const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
        if (!step) return
        e.preventDefault()
        e.stopPropagation()
        const next = (index + step + options.length) % options.length
        const group = e.currentTarget
        onChange(options[next])
        requestAnimationFrame(() => group.querySelectorAll<HTMLElement>('[role=radio]')[next]?.focus())
      }}
    >
      {options.map((color, i) => {
        const name = color ? BOARD_COLOR_NAMES[color] : 'No colour'
        const checked = i === index
        return (
          <Tip key={color ?? 'none'} label={name}>
            <button
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={name}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(color)}
              className="grid size-6 place-items-center rounded-md outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/60 pointer-coarse:size-9"
            >
              <span
                className={cn(
                  'size-4 rounded-full border border-foreground/15',
                  !color && 'bg-background bg-[linear-gradient(135deg,transparent_45%,var(--muted-foreground)_45%,var(--muted-foreground)_55%,transparent_55%)]',
                  checked && 'ring-2 ring-ring ring-offset-1 ring-offset-popover',
                )}
                style={color ? { background: boardFill(color) } : undefined}
              />
            </button>
          </Tip>
        )
      })}
    </div>
  )
}
