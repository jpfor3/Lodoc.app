import { useEffect } from 'react'
import { useLookEditing } from '@/components/settings/useLookEditing'
import { PreviewTiles, Segmented, SettingRow, SettingsPanel, StrengthSlider, SwitchRow } from '@/components/settings/controls'
import { FontPreview, SizeSample, TexturePreview } from '@/components/settings/previews'
import { TEXTURES } from '@/lib/appearance'
import { showPaperTextureSamples } from '@/lib/paper-texture'

/** The text sizes, with "Aa" at a size for each, smallest to largest */
const TEXT_SIZES = [
  { id: 's', name: 'Small', sample: 12 },
  { id: 'm', name: 'Default', sample: 14 },
  { id: 'l', name: 'Large', sample: 17 },
] as const

/** Settings › Pages: how notes look, from the font to the paper they are written on */
export function PagesSettings() {
  const { a, change, choose, resetFor, actions } = useLookEditing()

  // The texture tiles show the shader-rendered papers, not only the chosen one. They are drawn just after the page
  // has appeared, so the shader work doesn't hold up showing it
  useEffect(() => {
    const id = window.setTimeout(showPaperTextureSamples, 150)
    return () => window.clearTimeout(id)
  }, [])

  return (
    <div className="space-y-8">
      <SettingsPanel title="Text" onReset={resetFor('pages', ['pageFont', 'textSize', 'autoCover'])}>
        <SettingRow label="Font" setting="pageFont" stacked>
          <PreviewTiles
            label="Page font"
            value={a.pageFont}
            onChange={choose('pageFont')}
            options={[
              { value: 'sans', name: 'Sans serif', preview: <FontPreview font="sans" /> },
              { value: 'serif', name: 'Serif', preview: <FontPreview font="serif" /> },
            ]}
            columns={3}
          />
        </SettingRow>
        <SettingRow label="Text size" hint="Notes, cards and text on boards" setting="textSize">
          <Segmented
            label="Text size"
            value={a.textSize}
            onChange={choose('textSize')}
            options={TEXT_SIZES.map((s) => ({ value: s.id, name: s.name, icon: <SizeSample px={s.sample} />, ariaLabel: s.name }))}
          />
        </SettingRow>
        <SwitchRow
          id="ap-auto-cover"
          setting="autoCover"
          label="Automatic covers"
          hint="Notes without a chosen cover get a color gradient"
          checked={a.autoCover}
          onChange={(autoCover) => change({ autoCover })}
        />
      </SettingsPanel>

      <SettingsPanel
        title="Paper"
        hint="A texture under the text of every page"
        onReset={resetFor('pages', ['texture', 'textureStrength'])}
      >
        <SettingRow label="Texture" setting="texture" stacked>
          <PreviewTiles
            label="Page texture"
            value={a.texture}
            onChange={choose('texture')}
            options={TEXTURES.map((t) => ({ value: t.id, name: t.name, preview: <TexturePreview texture={t.id} /> }))}
            columns={4}
          />
        </SettingRow>
        {a.texture !== 'none' && (
          <SettingRow label="Strength" stacked>
            <StrengthSlider label="Page texture strength" value={a.textureStrength} onChange={(textureStrength) => change({ textureStrength })} />
          </SettingRow>
        )}
      </SettingsPanel>
      {/* At the end: the two that change everything above, each with its Undo beside it */}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1.5 border-t pt-5">{actions}</div>
    </div>
  )
}
