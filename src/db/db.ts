import Dexie, { type EntityTable } from 'dexie'
import type { ActivityEntry, Asset, Board, Folder, Note, NoteVersion, TrashEntry, VersionImage } from './schema'

// The database keeps its original name (from before the app was called Lodoc), or existing notes would vanish.
// Nothing outside the app may open it under another name or decide its name: the components page (src/gallery) has
// no database at all.
export const db = new Dexie('localnotes') as Dexie & {
  notes: EntityTable<Note, 'id'>
  folders: EntityTable<Folder, 'id'>
  boards: EntityTable<Board, 'id'>
  assets: EntityTable<Asset, 'id'>
  trash: EntityTable<TrashEntry, 'id'>
  activity: EntityTable<ActivityEntry, 'id'>
  versions: EntityTable<NoteVersion, 'id'>
  versionImages: EntityTable<VersionImage, 'hash'>
}

db.version(1).stores({
  notes: 'id, folderId, favorite, pinned, updatedAt',
  folders: 'id, parentId',
})

// v2: manual note order. Existing notes keep their previous order (most recently edited first).
db.version(2)
  .stores({
    notes: 'id, folderId, favorite, pinned, updatedAt',
    folders: 'id, parentId',
  })
  .upgrade((tx) =>
    tx
      .table('notes')
      .toCollection()
      .modify((note: Note) => {
        if (typeof note.order !== 'number') note.order = -note.updatedAt
      }),
  )

// v3: boards (infinite canvas) and the image bytes they use. Purely additive, notes and folders stay as they are.
db.version(3).stores({
  boards: 'id, createdAt',
  assets: 'id',
})

// v4: a trash for deleted notes, folders and boards (restorable for a while). Purely additive.
db.version(4).stores({
  trash: 'id, deletedAt',
})

// v5: Activity, a log of changes, deletions and messages (db/activity.ts). Purely additive.
db.version(5).stores({
  activity: 'id, at, item.id',
})

// v6: note history (db/versions.ts): earlier states of notes, and the images they use, stored once. Purely additive.
db.version(6).stores({
  versions: 'id, noteId, at',
  versionImages: 'hash',
})

// A newer version of the database can only open once every tab with an older one has closed it. A tab with the old app
// that is still open (on a phone often one long in the background, frozen, so it can't respond) holds it back, and
// until then nothing can be read: the app says so instead of showing an empty page (App.tsx), and goes on by itself
// once that tab lets go.
let blocked = false
const blockedListeners = new Set<() => void>()
function setBlocked(value: boolean) {
  blocked = value
  for (const listener of blockedListeners) listener()
}
db.on('blocked', () => setBlocked(true))
db.on('ready', () => setBlocked(false))
/** Whether opening the database waits for another tab (for useSyncExternalStore) */
export const databaseBlocked = {
  get: () => blocked,
  subscribe(listener: () => void) {
    blockedListeners.add(listener)
    return () => void blockedListeners.delete(listener)
  },
}

// The other way round: this tab is the old one. It closes the database so the newer tab can open it, and reloads into
// the new version: at once, or when it is next shown if it is in the background.
db.on('versionchange', () => {
  db.close()
  const reload = () => location.reload()
  if (document.visibilityState === 'hidden') document.addEventListener('visibilitychange', reload, { once: true })
  else reload()
  return false
})
