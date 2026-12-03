import { Monitor } from 'lucide-react'
import { Segmented, SettingRow, SettingsPanel } from '@/components/settings/controls'
import { updateAppearance, useAppearance } from '@/hooks/useAppearance'
import { useMediaQuery } from '@/hooks/useRootData'
import { cn } from '@/lib/utils'

/**
 * Settings › Accessibility: contrast and motion, each following the system (the default) or set for Lodoc. The hint
 * says what the system asks for right now.
 */
export function AccessibilitySettings() {
  const a = useAppearance()
  const systemHigh = useMediaQuery('(prefers-contrast: more)')
  const systemReduce = useMediaQuery('(prefers-reduced-motion: reduce)')
  const differs = a.contrast !== 'system' || a.motion !== 'system'

  return (
    <div className="space-y-8">
      <SettingsPanel
        title="Reading and motion"
        hint="System follows the settings of this device"
        onReset={differs ? () => updateAppearance({ contrast: 'system', motion: 'system' }) : undefined}
      >
        <SettingRow
          label="Contrast"
          hint={`Stronger text and outlines. Your system asks for ${systemHigh ? 'high' : 'standard'} contrast right now.`}
          setting="contrast"
          stacked
        >
          <Segmented
            label="Contrast"
            value={a.contrast}
            onChange={(contrast) => updateAppearance({ contrast })}
            options={[
              { value: 'system', name: 'System', icon: <Monitor />, ariaLabel: 'Contrast: follow system' },
              { value: 'more', name: 'High', icon: <ContrastSample high />, ariaLabel: 'High contrast' },
              { value: 'standard', name: 'Standard', icon: <ContrastSample high={false} />, ariaLabel: 'Standard contrast' },
            ]}
          />
        </SettingRow>
        <SettingRow
          label="Motion"
          hint={`Fewer animations and fades. Your system asks for ${systemReduce ? 'reduced' : 'full'} motion right now.`}
          setting="motion"
          stacked
        >
          <Segmented
            label="Motion"
            value={a.motion}
            onChange={(motion) => updateAppearance({ motion })}
            options={[
              { value: 'system', name: 'System', icon: <Monitor />, ariaLabel: 'Motion: follow system' },
              { value: 'reduce', name: 'Reduced', icon: <MotionSample moving={false} />, ariaLabel: 'Reduced motion' },
              { value: 'full', name: 'Full', icon: <MotionSample moving />, ariaLabel: 'Full motion' },
            ]}
          />
        </SettingRow>
      </SettingsPanel>
    </div>
  )
}

/** "Aa" in faint or strong ink */
function ContrastSample({ high }: { high: boolean }) {
  return <span className={cn('text-sm leading-none font-semibold', !high && 'opacity-45')}>Aa</span>
}

/** A dot with motion lines behind it, or a still dot */
function MotionSample({ moving }: { moving: boolean }) {
  return (
    <span className="flex items-center gap-0.5">
      {moving && (
        <span className="flex flex-col gap-0.5">
          <span className="h-0.5 w-1.5 rounded-full bg-current opacity-50" />
          <span className="h-0.5 w-2.5 rounded-full bg-current opacity-50" />
          <span className="h-0.5 w-1.5 rounded-full bg-current opacity-50" />
        </span>
      )}
      <span className="size-2.5 rounded-full bg-current opacity-80" />
    </span>
  )
}
