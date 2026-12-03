import { useLiveQuery } from 'dexie-react-hooks'
import { Download, FileText, Folder, FolderInput, FolderSync, RefreshCw, ShieldCheck, Upload, X } from 'lucide-react'
import { SettingRow, SettingsPanel } from '@/components/settings/controls'
import { useStorageUsed } from '@/components/settings/useStorageUsed'
import { Button } from '@/components/ui/button'
import { db } from '@/db/db'
import { exportBackup, useBackupStatus, usePersistedStorage } from '@/hooks/useBackupStatus'
import { useImportFile } from '@/hooks/useImportFile'
import { emitAppEvent } from '@/lib/app-events'
import { autoBackupSupported, backUpNow, chooseBackupFolder, resumeAutoBackup, stopAutoBackup } from '@/lib/auto-backup'
import { formatRelative } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Buttons in a row: outlined at 3:1 like every control here */
const OUTLINE = 'border-control-border'

/**
 * Settings › Backup & import: the backup file, automatic backups into a folder, notes from other apps, and how safe
 * the data is in this browser. The sidebar's Backup menu keeps the quick export and imports.
 */
export function BackupSettings() {
  const hasNotes = useLiveQuery(async () => (await db.notes.count()) > 0, [], false)
  const { auto, status, urgent, now } = useBackupStatus(hasNotes)
  const importFile = useImportFile()
  const persisted = usePersistedStorage()
  const used = useStorageUsed()

  return (
    <div className="space-y-8">
      <SettingsPanel title="Backup file">
        <SettingRow
          label="Notes, boards, images and your look"
          hint={
            // With automatic backup on, its "Last saved" below is the status
            auto.status === 'off' ? (
              <span className={cn(urgent && 'text-(--warning)')} data-backup-status>
                {status}
              </span>
            ) : (
              'As one .json file'
            )
          }
          setting="backupFile"
        >
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className={OUTLINE} onClick={() => void exportBackup()}>
              <Download /> Export backup
            </Button>
            <Button variant="outline" size="sm" className={OUTLINE} onClick={importFile.pick}>
              <Upload /> Import backup…
            </Button>
          </div>
        </SettingRow>
      </SettingsPanel>

      <SettingsPanel title="Automatic backup" hint="Into a folder on this computer, whenever something changes">
        {auto.status === 'off' ? (
          <SettingRow
            label="Back up to a folder"
            hint={autoBackupSupported ? 'The newest 7 backups are kept' : 'Needs Chrome or Edge on a computer'}
            setting="autoBackup"
          >
            {autoBackupSupported && (
              <Button variant="outline" size="sm" className={OUTLINE} onClick={() => void chooseBackupFolder()}>
                <FolderSync /> Choose a folder…
              </Button>
            )}
          </SettingRow>
        ) : (
          <>
            <SettingRow
              label="Folder"
              setting="autoBackup"
              hint={
                // The place the user chose, set apart from the text around it
                <span
                  className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-sm font-medium text-foreground"
                  title={auto.folder}
                  data-backup-folder
                >
                  <Folder aria-hidden className="size-(--icon-sm) shrink-0 text-muted-foreground" />
                  <span className="truncate">{auto.folder}</span>
                </span>
              }
            >
              <Button variant="outline" size="sm" className={OUTLINE} onClick={() => void chooseBackupFolder()}>
                Change…
              </Button>
            </SettingRow>
            {auto.status === 'paused' ? (
              <SettingRow
                label="Status"
                hint={
                  <span className="text-(--warning)" data-auto-backup-status>
                    Paused. The browser asks once per visit before writing here.
                  </span>
                }
              >
                <Button variant="outline" size="sm" className={OUTLINE} onClick={() => void resumeAutoBackup()}>
                  <RefreshCw /> Resume
                </Button>
              </SettingRow>
            ) : (
              <SettingRow
                label="Last saved"
                hint={
                  <span className={cn(auto.error && 'text-(--warning)')} data-auto-backup-status>
                    {auto.error ? `Could not save: ${auto.error}` : auto.lastSaved ? formatRelative(auto.lastSaved, now) : 'Not yet'}
                  </span>
                }
              >
                <Button variant="outline" size="sm" className={OUTLINE} onClick={() => void backUpNow()}>
                  <RefreshCw /> Back up now
                </Button>
              </SettingRow>
            )}
            <SettingRow label="Keep backing up" hint="The newest 7 backups are kept; older automatic ones are removed.">
              <Button variant="ghost" size="sm" onClick={() => void stopAutoBackup()}>
                <X /> Stop
              </Button>
            </SettingRow>
          </>
        )}
      </SettingsPanel>

      <SettingsPanel title="Import" hint="Notes from other apps, as Markdown">
        <SettingRow label="Markdown files" hint=".md files, or a .zip (e.g. a Notion export)" setting="import">
          <Button variant="outline" size="sm" className={OUTLINE} onClick={() => emitAppEvent('import-markdown-files')}>
            <FileText /> Import files…
          </Button>
        </SettingRow>
        {/* Folders can only be picked with a mouse-and-keyboard browser */}
        <div className="pointer-coarse:hidden">
          <SettingRow label="A Markdown folder" hint="With its subfolders and images (e.g. an Obsidian vault)">
            <Button variant="outline" size="sm" className={OUTLINE} onClick={() => emitAppEvent('import-markdown-folder')}>
              <FolderInput /> Import folder…
            </Button>
          </SettingRow>
        </div>
      </SettingsPanel>

      <SettingsPanel title="In this browser" hint={used !== null ? `Using ${used}, stored only in this browser` : 'Stored only in this browser'}>
        {persisted.supported ? (
          persisted.value ? (
            // Granted for good (browsers can't hand it back): a status, not a switch that can't be moved
            <SettingRow label="Kept safe" hint="The browser won't clear your notes when space runs low." setting="storage">
              <ShieldCheck aria-hidden data-persist-status className="size-(--icon) shrink-0 text-(--success)" />
            </SettingRow>
          ) : (
            <SettingRow
              label="Keep data safe"
              setting="storage"
              hint={
                <>
                  Asks the browser not to clear your notes when space runs low.
                  {persisted.denied && (
                    <span className="mt-1 block text-(--warning)" role="status">
                      The browser didn't allow it yet. It often does once Lodoc is installed or used more.
                    </span>
                  )}
                </>
              }
            >
              <Button variant="outline" size="sm" className={OUTLINE} onClick={() => void persisted.request()}>
                <ShieldCheck /> Keep data safe
              </Button>
            </SettingRow>
          )
        ) : (
          <SettingRow label="Your notes" hint="Saved in this browser on this device, never sent to a server." setting="storage">
            {null}
          </SettingRow>
        )}
      </SettingsPanel>
      {importFile.element}
    </div>
  )
}
