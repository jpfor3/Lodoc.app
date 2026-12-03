import { AppWindow } from 'lucide-react'

/**
 * Shown in place of the page while the database can't open yet: another tab still has Lodoc's older version open
 * (db/db.ts). The page appears by itself once that tab is closed or reloaded.
 */
export function DatabaseBlocked() {
  return (
    <div role="status" className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center" data-database-blocked>
      <AppWindow aria-hidden className="size-7 text-muted-foreground" strokeWidth={1.5} />
      <h1 className="font-page text-lg font-semibold tracking-tight text-balance">Lodoc is open in another tab</h1>
      <p className="max-w-sm text-sm text-balance text-muted-foreground">
        That tab still has an older version of Lodoc. Close it or reload it, and your notes open here right away.
      </p>
    </div>
  )
}
