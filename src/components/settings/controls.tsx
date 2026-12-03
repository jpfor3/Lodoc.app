import { Check } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { TEXTURE_STRENGTH_DEFAULT } from '@/lib/appearance'
import { cn } from '@/lib/utils'

// The building blocks of Settings. A section is a few panels; a panel is a card of rows, each row a setting with its
// name (and a hint) on the left and its control on the right, or under it where the control needs the width
// (picture tiles, sliders). Choices come in three kinds: a segmented control for a few short words, tiles with a
// small picture where seeing the option helps, and color swatches. The chosen option is always filled in the text
// color and carries a check or a filled segment, so it shows without relying on color. Every control has an outline
// of at least 3:1 against the panel (--control-border, WCAG 1.4.11).

/** A card of settings rows, with an optional title (and Reset) above it */
export function SettingsPanel({
  title,
  hint,
  onReset,
  children,
  className,
}: {
  title?: string
  hint?: ReactNode
  /** Shown only when the panel's settings differ from the defaults */
  onReset?: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <section aria-label={title} className={cn('space-y-2.5', className)}>
      {title && (
        <div className="flex min-h-7 items-end justify-between gap-2 px-1">
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
          </div>
          {onReset && (
            <Button variant="ghost" size="xs" onClick={onReset} aria-label={`Reset ${title}`}>
              Reset
            </Button>
          )}
        </div>
      )}
      <div className="divide-y overflow-hidden rounded-[calc(var(--radius)+0.25rem)] border bg-card text-card-foreground shadow-xs">
        {children}
      </div>
    </section>
  )
}

/**
 * One setting: its name and hint, and its control beside them (or under them with `stacked`). `setting` is its key
 * in the settings index (lib/settings-index.ts): search opens Settings at the row with that key and marks it.
 */
export function SettingRow({
  label,
  hint,
  htmlFor,
  setting,
  stacked = false,
  nowrap = false,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  /** The control's id, so the name is its label (switches) */
  htmlFor?: string
  setting?: string
  stacked?: boolean
  /** The control always beside the name (a switch), however narrow the row */
  nowrap?: boolean
  children: ReactNode
}) {
  return (
    <div
      data-setting={setting}
      className={cn(
        'scroll-mt-24 px-4 py-3.5 transition-colors data-[found=true]:bg-accent',
        stacked
          ? 'space-y-3'
          : cn('flex items-center justify-between gap-x-6 gap-y-2.5', nowrap ? 'flex-nowrap' : 'flex-wrap'),
      )}
    >
      <div className={cn('min-w-0 space-y-0.5', nowrap ? 'flex-1' : 'sm:max-w-[60%]')}>
        {htmlFor ? (
          <Label htmlFor={htmlFor} className="leading-normal">
            {label}
          </Label>
        ) : (
          <div className="text-sm font-medium">{label}</div>
        )}
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

type Option<T extends string> = {
  value: T
  name: ReactNode
  ariaLabel?: string
}

/**
 * A few short options in one bar, the chosen one filled; the fill slides to a new choice (not with reduced motion,
 * which index.css turns off everywhere). The options share the width evenly.
 */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: (Option<T> & { icon?: ReactNode })[]
  className?: string
}) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as T)}
      aria-label={label}
      spacing={0}
      className={cn(
        'settings-segmented relative grid w-full rounded-lg border border-control-border bg-muted/60 p-0.5 sm:w-auto sm:min-w-64',
        className,
      )}
      style={
        {
          gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        } as CSSProperties
      }
    >
      <span
        aria-hidden
        className="settings-segment-fill absolute inset-y-0.5 left-0.5 rounded-md bg-foreground shadow-sm transition-transform duration-200 ease-out friendly:bg-brand"
        style={{
          width: `calc((100% - 0.25rem) / ${options.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          aria-label={o.ariaLabel}
          className="relative z-10 h-8 min-w-0 gap-1.5 rounded-md! px-3 font-normal transition-colors hover:bg-transparent hover:text-foreground data-[state=on]:bg-transparent data-[state=on]:font-medium data-[state=on]:text-background data-[state=on]:hover:text-background friendly:data-[state=on]:text-primary-foreground friendly:data-[state=on]:hover:text-primary-foreground pointer-coarse:h-10 [&_svg]:size-4"
        >
          {o.icon && (
            <span aria-hidden className="flex shrink-0 items-center opacity-85">
              {o.icon}
            </span>
          )}
          <span className="truncate">{o.name}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/**
 * Options as tiles, each with a small picture of what it does (a window in light or dark, a font, a paper) and its
 * name under it. The chosen tile gets an outline in the text color and a check on its picture. How many tiles share
 * a row depends on the room the tiles have (a container query), not on the window, so they never get squeezed.
 */
export function PreviewTiles<T extends string>({
  label,
  value,
  onChange,
  options,
  columns = options.length,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  /** `hint`: a short line under the name (the styles) */
  options: (Option<T> & { preview: ReactNode; hint?: string })[]
  /** Tiles per row where there is room; in a narrow space up to three in a row, four as two rows of two */
  columns?: number
}) {
  const narrowColumns = options.length <= 3 ? options.length : 2
  return (
    <div className="@container w-full">
      <ToggleGroup
        type="single"
        value={value}
        onValueChange={(v) => v && onChange(v as T)}
        aria-label={label}
        spacing={0}
        className="grid w-full grid-cols-(--cols-narrow) gap-2 @md:grid-cols-(--cols) @md:gap-2.5"
        style={
          {
            '--cols': `repeat(${columns}, minmax(0, 1fr))`,
            '--cols-narrow': `repeat(${narrowColumns}, minmax(0, 1fr))`,
          } as CSSProperties
        }
      >
        {options.map((o) => {
          const chosen = o.value === value
          return (
            <ToggleGroupItem
              key={o.value}
              value={o.value}
              aria-label={o.ariaLabel}
              className="settings-tile h-auto min-w-0 flex-col items-stretch gap-0 overflow-hidden rounded-[calc(var(--radius)+0.125rem)]! border border-control-border bg-background p-0 text-left font-normal select-none hover:bg-background hover:text-foreground data-[state=on]:border-foreground data-[state=on]:bg-background data-[state=on]:ring-1 data-[state=on]:ring-foreground friendly:data-[state=on]:border-brand friendly:data-[state=on]:ring-brand"
            >
              <span aria-hidden className="relative block aspect-[16/10] w-full overflow-hidden border-b bg-muted/40">
                {o.preview}
                {chosen && (
                  <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-foreground text-background shadow-sm ring-2 ring-background friendly:bg-brand friendly:text-primary-foreground">
                    <Check className="size-3!" strokeWidth={3} />
                  </span>
                )}
              </span>
              <span className="block px-2.5 py-2">
                <span className={cn('block truncate text-sm', chosen && 'font-medium')}>{o.name}</span>
                {o.hint && <span className="mt-0.5 line-clamp-2 text-xs whitespace-normal leading-snug text-muted-foreground">{o.hint}</span>}
              </span>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>
    </div>
  )
}

/** Colors as round swatches; the chosen one ringed in the text color, with a check, and its name beside them */
export function SwatchPicker<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: T
  onChange: (value: T) => void
  options: { value: T; name: string; color: string }[]
}) {
  const chosen = options.find((o) => o.value === value)
  return (
    // The swatches stay in one row; the name beside them only where there is room for it (a container query)
    <div className="@container w-full">
      <div className="flex items-center gap-3">
        <ToggleGroup
          type="single"
          value={value}
          onValueChange={(v) => v && onChange(v as T)}
          aria-label={label}
          spacing={1.5}
          className="flex-nowrap"
        >
          {options.map((o) => (
            <ToggleGroupItem
              key={o.value}
              value={o.value}
              aria-label={o.name}
              title={o.name}
              className="size-9 min-w-0 rounded-full! p-0 hover:bg-transparent data-[state=on]:bg-transparent pointer-coarse:size-10"
            >
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-full border border-control-border text-foreground ring-offset-2 ring-offset-card transition-shadow',
                  o.value === value && 'ring-2 ring-foreground friendly:ring-brand',
                )}
                style={{ backgroundColor: o.color }}
              >
                {o.value === value && <Check aria-hidden className="size-3.5!" strokeWidth={3} />}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {/* A fixed slot for the name, so choosing a longer one doesn't move or wrap the row */}
        <span aria-hidden className="hidden w-20 shrink-0 truncate text-sm text-muted-foreground @sm:block">
          {chosen?.name}
        </span>
      </div>
    </div>
  )
}

/** An on/off setting: a row with the switch on the right */
export function SwitchRow({
  id,
  label,
  hint,
  checked,
  onChange,
  disabled,
  setting,
}: {
  id: string
  label: string
  hint?: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  setting?: string
}) {
  return (
    <SettingRow label={label} hint={hint} htmlFor={id} setting={setting} nowrap>
      {/* An outlined track and a solid knob when off, so the switch and its state show at 3:1 or more */}
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        className="ml-auto shrink-0 data-unchecked:border-control-border data-unchecked:bg-muted dark:data-unchecked:bg-muted data-unchecked:**:data-[slot=switch-thumb]:bg-foreground/70"
      />
    </SettingRow>
  )
}

/** 0–100 %, with a dot marking the default (50 %, each texture's tuned strength) */
export function StrengthSlider({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <Slider
      thumbLabel={label}
      thumbValueText={`${value} %`}
      min={0}
      max={100}
      step={5}
      marker={TEXTURE_STRENGTH_DEFAULT}
      value={[value]}
      onValueChange={([v]) => onChange(v)}
      className="h-6 [--slider-thumb:1.5rem] **:data-[slot=slider-range]:bg-transparent **:data-[slot=slider-thumb]:size-(--slider-thumb) **:data-[slot=slider-thumb]:border-foreground/70 **:data-[slot=slider-thumb]:shadow-md **:data-[slot=slider-track]:h-6! **:data-[slot=slider-track]:border **:data-[slot=slider-track]:border-control-border **:data-[slot=slider-track]:bg-[color-mix(in_oklab,var(--muted)_60%,var(--background))]"
    />
  )
}
