import { Blend, Monitor, Moon, MousePointerClick, PaintBucket, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useEffect } from 'react'
import {
  PreviewTiles,
  Segmented,
  SettingRow,
  SettingsPanel,
  StrengthSlider,
  SwatchPicker,
  SwitchRow,
} from '@/components/settings/controls'
import { FontSample, SidebarGlyph, SizeSample, StylePreview, TexturePreview } from '@/components/settings/previews'
import { useLookEditing } from '@/components/settings/useLookEditing'
import { useRootData } from '@/hooks/useRootData'
import { useWideScreen } from '@/hooks/useWideScreen'
import {
  RADIUS_PRESETS,
  STYLES,
  styleOf,
  TEXT_SIZE_NAMES,
  TEXT_SIZES,
  textureIn,
  texturesFor,
  TINTS,
  tintSwatchColor,
  withStyle,
  type Style,
  type TextSize,
} from '@/lib/appearance'
import { showPaperTextureSamples } from '@/lib/paper-texture'

/**
 * Settings › Appearance: the whole look in one place, in four panels. Theme (style, light or dark, the tint and where
 * it shows), Text (its size, for all of Lodoc, and the font of notes), Background (gradient and texture) and
 * Interface (sidebar, corners, grain). Each setting is one row with its control beside it, without a description
 * where the name and the control say enough; a row the style or another setting decides is greyed and says why. The
 * styles and textures have pictures, the app around them shows every other change as it is made.
 */
export function AppearanceSettings() {
  const { a, theme, setMode, change, choose, resetFor, actions } = useLookEditing()
  const wide = useWideScreen()
  const { resolvedTheme } = useTheme()
  const mode = resolvedTheme === 'dark' ? 'dark' : 'light'
  // High contrast leaves the gradient out (lib/appearance.ts), so its switch would do nothing then: it says so
  const high = useRootData('contrast') === 'high'
  const style = styleOf(a.style)
  // Each style's tile: the current look for the chosen one, the others as choosing them would make it (withStyle)
  const lookOf = (id: Style) => {
    const look = id === a.style ? a : withStyle(a, id)
    return { tint: look.tint, colorOn: look.colorOn }
  }
  const tint = TINTS.find((t) => t.id === a.tint) ?? TINTS[0]
  // A texture of another style (Shapes outside Friendly) shows as none
  const texture = textureIn(a.texture, a.style)

  // The texture tiles show the shader-rendered papers, not only the chosen one. They are drawn just after the page
  // has appeared, so the shader work doesn't hold up showing it
  useEffect(() => {
    const id = window.setTimeout(showPaperTextureSamples, 150)
    return () => window.clearTimeout(id)
  }, [])

  return (
    <div className="space-y-8">
      <SettingsPanel title="Theme" onReset={resetFor('theme')}>
        <SettingRow label="Style" setting="style" stacked>
          <PreviewTiles
            label="Style"
            value={a.style}
            onChange={choose('style')}
            options={STYLES.map((s) => ({ value: s.id, name: s.name, hint: s.hint, preview: <StylePreview {...lookOf(s.id)} style={s.id} /> }))}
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
        {/* The name, as the swatches have none */}
        <SettingRow label="Tint" hint={tint.name} setting="tint">
          <SwatchPicker
            label="Tint"
            value={a.tint}
            onChange={choose('tint')}
            options={TINTS.map((t) => ({ value: t.id, name: t.name, color: tintSwatchColor(t, mode) }))}
          />
        </SettingRow>
        {/* Only with a tint: Neutral has no colour to show */}
        {a.tint !== 'neutral' && (
          <SettingRow label="Colour on" setting="colorOn">
            <Segmented
              label="Where the tint shows"
              value={a.colorOn}
              onChange={choose('colorOn')}
              options={[
                { value: 'background', name: 'Background', icon: <PaintBucket /> },
                { value: 'accent', name: 'Accent', icon: <MousePointerClick /> },
                { value: 'both', name: 'Both', icon: <Blend /> },
              ]}
            />
          </SettingRow>
        )}
      </SettingsPanel>

      <SettingsPanel title="Text" onReset={resetFor('text')}>
        <SettingRow label="Size" setting="textSize">
          <Segmented
            label="Text size"
            value={a.textSize}
            onChange={choose('textSize')}
            options={(Object.keys(TEXT_SIZES) as TextSize[]).map((id) => ({
              value: id,
              name: TEXT_SIZE_NAMES[id],
              ariaLabel: TEXT_SIZE_NAMES[id],
              icon: <SizeSample px={Math.round(14 * TEXT_SIZES[id])} />,
            }))}
          />
        </SettingRow>
        <SettingRow label="Font for notes" setting="pageFont">
          <Segmented
            label="Page font"
            value={a.pageFont}
            onChange={choose('pageFont')}
            options={[
              { value: 'sans', name: 'Sans serif', icon: <FontSample font="sans" /> },
              { value: 'serif', name: 'Serif', icon: <FontSample font="serif" /> },
            ]}
          />
        </SettingRow>
      </SettingsPanel>

      <SettingsPanel title="Background" onReset={resetFor('background')}>
        <SwitchRow
          id="ap-gradient"
          setting="gradient"
          label="Gradient"
          disabledReason={!style.gradient ? `${style.name} keeps one flat surface for its shadows` : high ? 'Off while high contrast is on' : undefined}
          checked={a.gradient}
          onChange={(gradient) => change({ gradient })}
        />
        <SettingRow label="Texture" setting="texture" stacked>
          <PreviewTiles
            label="Page texture"
            value={texture}
            onChange={choose('texture')}
            options={texturesFor(a.style).map((t) => ({ value: t.id, name: t.name, preview: <TexturePreview texture={t.id} /> }))}
          />
        </SettingRow>
        {texture !== 'none' && (
          <SettingRow label="Texture strength" stacked>
            <StrengthSlider label="Page texture strength" value={a.textureStrength} onChange={(textureStrength) => change({ textureStrength })} />
          </SettingRow>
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
