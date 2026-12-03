import type { SettingsSection } from '@/hooks/useRoute'

/**
 * Every setting by name, so the command palette finds "serif" or "dark mode" and opens Settings right at it. The
 * key is the row's data-setting attribute in its section (SettingRow's `setting`).
 */
export const SETTINGS_INDEX: { key: string; label: string; section: SettingsSection; keywords: string }[] = [
  { key: 'style', label: 'Style', section: 'appearance', keywords: 'friendly tactile quiet soft neumorphic neumorphism shadow depth colorful colourful playful plain minimal' },
  { key: 'mode', label: 'Light or dark mode', section: 'appearance', keywords: 'theme dark light system night' },
  { key: 'tint', label: 'Tint', section: 'appearance', keywords: 'color colour neutral sand rose sage sky periwinkle blue lavender' },
  { key: 'gradient', label: 'Gradient', section: 'appearance', keywords: 'background glow' },
  { key: 'tintedText', label: 'Tinted text', section: 'appearance', keywords: 'text color' },
  { key: 'sidebar', label: 'Sidebar style', section: 'appearance', keywords: 'floating connected' },
  { key: 'corners', label: 'Corners', section: 'appearance', keywords: 'radius rounded sharp round' },
  { key: 'uiGrain', label: 'Grain', section: 'appearance', keywords: 'noise texture interface' },
  { key: 'pageFont', label: 'Page font', section: 'pages', keywords: 'serif sans typeface' },
  { key: 'textSize', label: 'Text size', section: 'pages', keywords: 'bigger smaller large small zoom' },
  { key: 'autoCover', label: 'Automatic covers', section: 'pages', keywords: 'cover gradient header' },
  { key: 'texture', label: 'Page texture', section: 'pages', keywords: 'paper laid dots background' },
  { key: 'contrast', label: 'Contrast', section: 'accessibility', keywords: 'high contrast readable' },
  { key: 'motion', label: 'Motion', section: 'accessibility', keywords: 'reduce animation' },
  { key: 'backupFile', label: 'Backup file', section: 'backup', keywords: 'export import json' },
  { key: 'autoBackup', label: 'Automatic backup', section: 'backup', keywords: 'folder sync' },
  { key: 'import', label: 'Import Markdown', section: 'backup', keywords: 'obsidian notion zip md' },
  { key: 'storage', label: 'Keep data safe', section: 'backup', keywords: 'storage persist browser space' },
  { key: 'version', label: 'Version', section: 'about', keywords: 'release changelog' },
]
