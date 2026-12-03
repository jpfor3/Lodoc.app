// "First steps": six things to do once, to get to know Lodoc by doing them (components/first-steps). Each one ticks
// itself off when it is done, wherever that happens. Most are read from what exists (a note, a board, a backup); the
// two that leave nothing behind (picking a look, opening search) are remembered here when they happen.

/** Stored in this browser: never change an id */
export const STEP_IDS = ['write', 'shape', 'look', 'find', 'board', 'backup'] as const
export type StepId = (typeof STEP_IDS)[number]

export type Step = { id: StepId; title: string }

export const STEPS: Step[] = [
  { id: 'write', title: 'Write your first note' },
  { id: 'shape', title: 'Shape it with /' },
  { id: 'look', title: 'Pick your look' },
  { id: 'find', title: 'Find anything' },
  { id: 'board', title: 'Start a board' },
  { id: 'backup', title: 'Keep a copy' },
]

type Stored = {
  /** Steps done that leave nothing to read them from */
  done: StepId[]
  /** Put away for good ("Hide", or "Done" once all are done); Settings › About brings it back */
  hidden?: boolean
  /** The small pill on notes and folders closed; the card on the Overview stays */
  pillClosed?: boolean
  /** The card on the Overview folded to its heading */
  collapsed?: boolean
}

const KEY = 'localnotes:firstSteps'
const EMPTY: Stored = { done: [] }

function read(): Stored {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Stored> | null
    if (!parsed || typeof parsed !== 'object') return EMPTY
    const done = Array.isArray(parsed.done) ? parsed.done.filter((id): id is StepId => STEP_IDS.includes(id as StepId)) : []
    return { done, hidden: parsed.hidden === true, pillClosed: parsed.pillClosed === true, collapsed: parsed.collapsed === true }
  } catch {
    return EMPTY
  }
}

let current = read()
const listeners = new Set<() => void>()

function write(next: Stored) {
  current = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // kept for this visit only
  }
  for (const listener of listeners) listener()
}

// Another tab ticked something off or hid the card
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return
    current = read()
    for (const listener of listeners) listener()
  })
}

/** For useSyncExternalStore */
export const firstStepsStore = {
  get: () => current,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
}

/** A step done that leaves nothing behind to read it from (picking a look, opening search) */
export function markStep(id: StepId) {
  if (current.done.includes(id)) return
  write({ ...current, done: [...current.done, id] })
}

export const hideFirstSteps = () => write({ ...current, hidden: true })
export const closeFirstStepsPill = () => write({ ...current, pillClosed: true })
export const setFirstStepsCollapsed = (collapsed: boolean) => write({ ...current, collapsed })
/** Back from Settings or the command palette: the card shows again, unfolded, and so does the pill */
export const showFirstSteps = () => write({ ...current, hidden: false, pillClosed: false, collapsed: false })
