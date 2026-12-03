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
import { ModePreview, SidebarPreview, StylePreview } from '@/components/settings/previews'
import { useLookEditing } from '@/components/settings/useLookEditing'
import { useRootData } from '@/hooks/useRootData'
import { useWideScreen } from '@/hooks/useWideScreen'
import { RADIUS_PRESETS, STYLES, styleOf, TINTS, tintSwatchColor } from '@/lib/appearance'

/**
 * Settings › Appearance: light or dark, the tint, and the interface around the pages. The app around it shows each
 * change as it is made.
 */
export function AppearanceSettings() {
  const { a, theme, setMode, change, choose, resetFor, actions } = useLookEditing()
  const wide = useWideScreen()
  const { resolvedTheme } = useTheme()
  const mode = resolvedTheme === 'dark' ? 'dark' : 'light'
  // High contrast leaves the gradient out (lib/appearance.ts), so its switch would do nothing then
  const high = useRootData('contrast') === 'high'

  return (
    <div className="space-y-8">
      <SettingsPanel title="Theme" onReset={resetFor('theme')}>
        <SettingRow label="Style" hint="The character of Lodoc: shapes, depth and small touches. Your tint colors each one." setting="style" stacked>
          <PreviewTiles
            label="Style"
            value={a.style}
            onChange={choose('style')}
            options={STYLES.map((s) => ({ value: s.id, name: s.name, hint: s.hint, preview: <StylePreview style={s.id} /> }))}
            columns={3}
          />
        </SettingRow>
        <SettingRow label="Mode" setting="mode" stacked>
          <PreviewTiles
            label="Color mode"
            value={(theme ?? 'system') as 'light' | 'dark' | 'system'}
            onChange={setMode}
            options={[
              { value: 'system', name: 'System', ariaLabel: 'Follow system', preview: <ModePreview mode="system" /> },
              { value: 'light', name: 'Light', ariaLabel: 'Light mode', preview: <ModePreview mode="light" /> },
              { value: 'dark', name: 'Dark', ariaLabel: 'Dark mode', preview: <ModePreview mode="dark" /> },
            ]}
            columns={3}
          />
        </SettingRow>
        <SettingRow label="Tint" hint="The accent and surface color, in every style" setting="tint" stacked>
          <SwatchPicker
            label="Tint"
            value={a.tint}
            onChange={choose('tint')}
            options={TINTS.map((t) => ({
              value: t.id,
              name: t.name,
              // A fuller shade of the tint: the page colors themselves are too pale to tell apart at this size
              color: t.chroma ? `oklch(${mode === 'dark' ? 0.55 : 0.78} ${t.chroma * 5} ${t.hue})` : tintSwatchColor(t, mode),
            }))}
          />
        </SettingRow>
        {!high && (
          <SwitchRow
            id="ap-gradient"
            setting="gradient"
            label="Gradient"
            hint={
              styleOf(a.style).gradient ? 'A soft glow of the tint from the top' : `${styleOf(a.style).name} keeps one flat surface for its shadows`
            }
            disabled={!styleOf(a.style).gradient}
            checked={a.gradient && styleOf(a.style).gradient}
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
          <SettingRow label="Sidebar" setting="sidebar" stacked>
            <PreviewTiles
              label="Sidebar style"
              value={a.sidebar}
              onChange={choose('sidebar')}
              options={[
                { value: 'connected', name: 'Connected', preview: <SidebarPreview floating={false} /> },
                { value: 'floating', name: 'Floating', preview: <SidebarPreview floating /> },
              ]}
              columns={3}
            />
          </SettingRow>
        )}
        <SettingRow label="Corners" setting="corners">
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
