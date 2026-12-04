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
 * The sidebar footer's control for export and import: a row with where the backups stand. Grey while all is well;
 * amber with a filled alert icon once a backup is due (none yet, a week since the last, or the automatic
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
          {/* A row like Settings above it: Backup, and on the right when the last one was made */}
          <button
            type="button"
            aria-label={`Backup. ${status}${overdue ? ', backup recommended' : ''}`}
            className={cn(
              'flex h-9 w-full items-center gap-2 rounded-md pr-2 pl-2 text-sm text-sidebar-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/60 pointer-coarse:h-10',
              overdue
                ? 'bg-amber-100 text-amber-900 hover:bg-amber-200/70 data-[state=open]:bg-amber-200/70 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25'
                : 'hover:bg-sidebar-accent data-[state=open]:bg-sidebar-accent',
            )}
            data-backup-pill
            data-overdue={overdue || undefined}
          >
            {/* Filled, so it shows at this size; the "!" in the row's color */}
            {overdue ? (
              <AlertFilled aria-hidden className="size-(--icon) shrink-0 text-amber-700 dark:text-amber-300" markClassName="text-amber-100 dark:text-sidebar" />
            ) : (
              <ArchiveRestore aria-hidden className="size-(--icon) shrink-0 text-muted-foreground friendly:text-peach" />
            )}
            <span aria-hidden className="shrink-0">
              Backup
            </span>
            <span aria-hidden className={cn('ml-auto min-w-0 truncate text-xs', overdue ? 'font-medium' : 'text-muted-foreground')}>
              {short}
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-64">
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
