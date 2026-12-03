import { ArchiveRestore, Download, FileText, FolderInput, Settings, Upload } from 'lucide-react'
import { AlertFilled } from '@/components/icons/AlertFilled'
import { useImportFile } from '@/hooks/useImportFile'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { exportBackup, useBackupStatus } from '@/hooks/useBackupStatus'
import { openSettings } from '@/hooks/useRoute'
import { emitAppEvent } from '@/lib/app-events'
import { cn } from '@/lib/utils'

/**
 * One footer control for export and import: where the backups stand, in a small pill beside Settings. Grey while
 * all is well; amber with a filled alert icon once a backup is due (none yet, a week since the last, or the automatic
 * backup paused or failing), so it is noticed. Automatic backups and keeping data safe live in Settings → Backup.
 */
export function BackupMenu({ hasNotes }: { hasNotes: boolean }) {
  const { auto, status, short, overdue, refresh } = useBackupStatus(hasNotes)
  const importFile = useImportFile()
  // Only while automatic backup is in use ("off" would just be noise)
  const autoSummary =
    auto.status === 'on' ? `Backing up to “${auto.folder}”` : auto.status === 'paused' ? 'Automatic backup paused' : null

  return (
    <>
      <DropdownMenu onOpenChange={(open) => open && refresh()}>
        <DropdownMenuTrigger asChild>
          {/* A pill beside Settings: the backup icon and when the last one was made; it opens export and import */}
          <button
            type="button"
            aria-label={`Backup. ${status}${overdue ? ', backup recommended' : ''}`}
            title="Backup"
            className={cn(
              'flex h-8 max-w-[55%] shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/60 pointer-coarse:h-10',
              overdue
                ? 'bg-amber-100 font-medium text-amber-800 hover:bg-amber-200/70 data-[state=open]:bg-amber-200/70 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/25'
                : 'bg-muted text-muted-foreground hover:bg-sidebar-accent hover:text-foreground data-[state=open]:bg-sidebar-accent',
            )}
            data-backup-pill
            data-overdue={overdue || undefined}
          >
            {/* Filled, so it shows at this size; the "!" in the pill color */}
            {overdue ? (
              <AlertFilled aria-hidden className="size-3.5 shrink-0" markClassName="text-amber-100 dark:text-sidebar" />
            ) : (
              <ArchiveRestore aria-hidden className="size-3.5 shrink-0" />
            )}
            <span aria-hidden className="truncate">
              {short}
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" className="w-64">
          <DropdownMenuItem onSelect={() => void exportBackup()}>
            <Download /> Export backup
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={importFile.pick}>
            <Upload /> Import backup…
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => emitAppEvent('import-markdown-files')}>
            <FileText />
            <span className="flex flex-col">
              <span>Import Markdown…</span>
              <span className="text-xs text-muted-foreground">.md files, or a .zip (e.g. a Notion export)</span>
            </span>
          </DropdownMenuItem>
          {/* Folders can only be picked with a mouse-and-keyboard browser */}
          <DropdownMenuItem className="pointer-coarse:hidden" onSelect={() => emitAppEvent('import-markdown-folder')}>
            <FolderInput />
            <span className="flex flex-col">
              <span>Import a Markdown folder…</span>
              <span className="text-xs text-muted-foreground">With its subfolders and images (e.g. an Obsidian vault)</span>
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => openSettings('backup')}>
            <Settings />
            <span className="flex flex-col">
              <span>Backup settings…</span>
              {autoSummary && <span className="text-xs text-muted-foreground">{autoSummary}</span>}
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {importFile.element}
    </>
  )
}
