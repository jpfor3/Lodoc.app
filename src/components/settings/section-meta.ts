import { ArchiveRestore, FileText, Info, Keyboard, Palette, type LucideIcon } from 'lucide-react'
import type { ComponentType } from 'react'
import { UniversalAccess } from '@/components/icons/UniversalAccess'
import type { SettingsSection } from '@/hooks/useRoute'

/**
 * The sections of Settings: their names, a line on what each holds and an icon, for the section list, the
 * command palette and the page's heading. Light on purpose (no section's code), so the palette can use it
 * without loading Settings. A new section is a line here, its id in SETTINGS_SECTIONS (hooks/useRoute.ts) and its
 * component in SettingsView.
 */
export const SECTION_META: Record<
  SettingsSection,
  { title: string; description: string; icon: LucideIcon | ComponentType<{ className?: string }>; keywords: string }
> = {
  appearance: {
    title: 'Appearance',
    description: 'Light or dark, a tint, and how the interface looks',
    icon: Palette,
    keywords: 'theme look color mode',
  },
  pages: {
    title: 'Pages',
    description: 'Font, text size, covers and paper for your notes',
    icon: FileText,
    keywords: 'notes typography writing',
  },
  accessibility: {
    title: 'Accessibility',
    description: 'Contrast and motion, from your system or set here',
    icon: UniversalAccess,
    keywords: 'a11y',
  },
  backup: {
    title: 'Backup & import',
    description: 'A backup file, automatic backups, and notes from other apps',
    icon: ArchiveRestore,
    keywords: 'export restore markdown storage',
  },
  shortcuts: {
    title: 'Keyboard shortcuts',
    description: 'Every key that does something in Lodoc',
    icon: Keyboard,
    keywords: 'keys hotkeys',
  },
  about: {
    title: 'About Lodoc',
    description: 'Version, what is new, and where your notes live',
    icon: Info,
    keywords: 'version help docs privacy',
  },
}
