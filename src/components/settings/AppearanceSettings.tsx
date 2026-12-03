import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import {
  PreviewTiles,
  Segmented,
  SettingRow,
  SettingsPanel,
  StrengthSlider,
  SwatchPicker,
  SwitchRow,
} from '@/components/settings/controls'
import { SidebarGlyph, StylePreview } from '@/components/settings/previews'
import { useLookEditing } from '@/components/settings/useLookEditing'
import { useRootData } from '@/hooks/useRootData'
import { useWideScreen } from '@/hooks/useWideScreen'
import { RADIUS_PRESETS, STYLES, styleOf, TINTS, tintSwatchColor, withStyle } from '@/lib/appearance'

/**
 * Settings › Appearance: the style, light or dark, the tint, and the interface around the pages. Each setting is one
 * row with its control beside it; only the styles have pictures, the app around them shows every other change as it
 * is made.
 */
export function AppearanceSettings() {
  const { a, theme, setMode, change, choose, resetFor, actions } = useLookEditing()
  const wide = useWideScreen()
  const { resolvedTheme } = useTheme()
  const mode = resolvedTheme === 'dark' ? 'dark' : 'light'
  // High contrast leaves the gradient out (lib/appearance.ts), so its switch would do nothing then
  const high = useRootData('contrast') === 'high'
  const style = styleOf(a.style)
  const tint = TINTS.find((t) => t.id === a.tint) ?? TINTS[0]
  // A style brings its own tint and corners (appearance-options.ts); the hints say which ones they are
  const own = (value: string, key: keyof typeof style.defaults) => (style.defaults[key] === value ? ` · ${style.name}'s own` : '')

  return (
    <div className="space-y-8">
      <SettingsPanel title="Theme" onReset={resetFor('theme')}>
        <SettingRow label="Style" hint="Shapes, depth and small touches. Each brings its own tint and corners, which you can change." setting="style" stacked>
          <PreviewTiles
            label="Style"
            value={a.style}
            onChange={choose('style')}
            options={STYLES.map((s) => ({ value: s.id, name: s.name, hint: s.hint, preview: <StylePreview style={s.id} tint={withStyle(a, s.id).tint} /> }))}
            columns={3}
          />
        </SettingRow>
        <SettingRow label="Mode" setting="mode">
          <Segmented
            label="Color mode"
            value={(theme ?? 'system') as 'light' | 'dark' | 'system'}
            onChange={setMode}
            options={[
              { value: 'system', name: 'System', ariaLabel: 'Follow system', icon: <Monitor /> },
              { value: 'light', name: 'Light', ariaLabel: 'Light mode', icon: <Sun /> },
              { value: 'dark', name: 'Dark', ariaLabel: 'Dark mode', icon: <Moon /> },
            ]}
          />
        </SettingRow>
        <SettingRow label="Tint" hint={`${tint.name}${own(tint.id, 'tint')}`} setting="tint">
          <SwatchPicker
            label="Tint"
            value={a.tint}
            onChange={choose('tint')}
            options={TINTS.map((t) => ({ value: t.id, name: t.name, color: tintSwatchColor(t, mode) }))}
          />
        </SettingRow>
        {!high && (
          <SwitchRow
            id="ap-gradient"
            setting="gradient"
            label="Gradient"
            hint={style.gradient ? 'A soft glow of the tint from the top' : `${style.name} keeps one flat surface for its shadows`}
            disabled={!style.gradient}
            checked={a.gradient && style.gradient}
            onChange={(gradient) => change({ gradient })}
          />
        )}
        {/* Only with a tint: neutral has no color to tint the text with */}
        {a.tint !== 'neutral' && (
          <SwitchRow
            id="ap-tinted-text"
            setting="tintedText"
            label="Tinted text"
            hint="Text takes on a little of the tint"
            checked={a.tintedText}
            onChange={(tintedText) => change({ tintedText })}
          />
        )}
      </SettingsPanel>

      <SettingsPanel title="Interface" onReset={resetFor('interface')}>
        {/* Desktop only: on a phone the sidebar lies over the page, and a floating one would only take room */}
        {wide && (
          <SettingRow label="Sidebar" setting="sidebar">
            <Segmented
              label="Sidebar style"
              value={a.sidebar}
              onChange={choose('sidebar')}
              options={[
                { value: 'connected', name: 'Connected', icon: <SidebarGlyph floating={false} /> },
                { value: 'floating', name: 'Floating', icon: <SidebarGlyph floating /> },
              ]}
            />
          </SettingRow>
        )}
        <SettingRow label="Corners" hint={style.defaults.corners === a.corners ? `${style.name}'s own` : undefined} setting="corners">
          <Segmented
            label="Corner style"
            value={a.corners}
            onChange={choose('corners')}
            options={RADIUS_PRESETS.map((p) => ({ value: p.id, name: p.name, icon: <CornerSample px={p.px} /> }))}
          />
        </SettingRow>
        <SwitchRow
          id="ap-ui-grain"
          setting="uiGrain"
          label="Grain"
          hint="A fine grain on the sidebar, menus and panels"
          checked={a.uiGrain}
          onChange={(uiGrain) => change({ uiGrain })}
        />
        {a.uiGrain && (
          <SettingRow label="Grain intensity" stacked>
            <StrengthSlider label="Interface grain intensity" value={a.uiGrainStrength} onChange={(uiGrainStrength) => change({ uiGrainStrength })} />
          </SettingRow>
        )}
      </SettingsPanel>
      {/* At the end: the two that change everything above, each with its Undo beside it */}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5 border-t pt-5">{actions}</div>
    </div>
  )
}

function CornerSample({ px }: { px: number }) {
  return <span className="block size-3.5 border-t-2 border-l-2 border-current" style={{ borderTopLeftRadius: Math.round(px * 0.7) }} />
}
