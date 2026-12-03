import { buddyMarkup, SOFT_COLORS, type BuddyColor, type BuddyFace, type BuddyShape } from './buddies'

// Buddies you can play with (the app's overview, welcome and empty places, and the website). Point at one and it
// hops. Poke it (click) and it squishes and looks surprised. Poke it three times in a row and it ducks away, then
// pops back up a moment later in another colour, with a new face. Plain DOM, so the app (components/Buddy.tsx) and
// the website (site/) share it; the motion is in styles/buddies.css. Buddies are decorative and hidden from screen
// readers, so this is only a bit of fun for the pointer: nothing depends on it.

const BOLD: readonly BuddyColor[] = ['blue', 'red', 'yellow', 'green']
const GLAD_FACES: readonly BuddyFace[] = ['happy', 'glad', 'wink']
/** Pokes in a row (each within this long of the one before) that make a buddy duck away */
const POKES_TO_HIDE = 3
const POKE_GAP_MS = 900
/** How long it surprised looks, and how long it stays away */
const SURPRISED_MS = 650
const AWAY_MS = 2000

type Play = { pokes: number; last: number; timer?: number }
const play = new WeakMap<SVGSVGElement, Play>()

const pick = <T,>(list: readonly T[], not?: T) => {
  const options = list.filter((x) => x !== not)
  return options[Math.floor(Math.random() * options.length)]
}

/** Draws it again with another face (its shape, colour and edge are kept on it as data attributes) */
function draw(el: SVGSVGElement, face: BuddyFace | null) {
  const { shape, color, outline } = el.dataset
  el.innerHTML = buddyMarkup(shape as BuddyShape, color as BuddyColor, face, outline === 'true')
}

/** Plays one of its animation classes from the start */
function once(el: SVGSVGElement, className: string, delayMs = 0) {
  el.classList.remove('buddy-hop', 'buddy-squish')
  el.style.animationDelay = delayMs ? `${delayMs}ms` : ''
  void el.getBoundingClientRect()
  el.classList.add(className)
}

/** A little hop (also for a buddy that belongs to something pointed at, with a delay to hop one after another) */
export function hopBuddy(el: SVGSVGElement, delayMs = 0) {
  if (el.classList.contains('buddy-away') || el.classList.contains('buddy-hop') || el.classList.contains('buddy-squish')) return
  once(el, 'buddy-hop', delayMs)
}

/** A poke: a squish and a surprised face, or after a few in a row, away and back in another colour */
export function pokeBuddy(el: SVGSVGElement, onBack?: (el: SVGSVGElement) => void) {
  if (el.classList.contains('buddy-away')) return
  const state = play.get(el) ?? { pokes: 0, last: 0 }
  play.set(el, state)
  const now = Date.now()
  state.pokes = now - state.last < POKE_GAP_MS ? state.pokes + 1 : 1
  state.last = now
  window.clearTimeout(state.timer)
  const face = (el.dataset.face || null) as BuddyFace | null

  if (state.pokes < POKES_TO_HIDE) {
    draw(el, face ? 'oh' : null)
    once(el, 'buddy-squish')
    state.timer = window.setTimeout(() => draw(el, face), SURPRISED_MS)
    return
  }

  // Enough: it ducks away, and comes back as a new friend in the same kind of colour (soft or bold)
  state.pokes = 0
  el.classList.remove('buddy-hop', 'buddy-squish')
  el.classList.add('buddy-away')
  state.timer = window.setTimeout(() => {
    const color = el.dataset.color as BuddyColor
    const family = (SOFT_COLORS as readonly BuddyColor[]).includes(color) ? SOFT_COLORS : BOLD
    el.dataset.color = pick(family, color)
    const next = face ? pick(GLAD_FACES, face) : null
    if (next) el.dataset.face = next
    draw(el, next)
    el.classList.remove('buddy-away')
    onBack?.(el)
  }, AWAY_MS)
}

/** Makes a buddy playable: it hops when pointed at and can be poked. Returns a function that stops it. */
export function bindBuddy(el: SVGSVGElement, onBack?: (el: SVGSVGElement) => void) {
  el.classList.add('buddy-play')
  const enter = (e: PointerEvent) => e.pointerType === 'mouse' && hopBuddy(el)
  const click = () => pokeBuddy(el, onBack)
  // Its own animations end (the eyes' blinking runs on, inside it)
  const end = (e: AnimationEvent) => {
    if (e.target !== el) return
    el.classList.remove('buddy-hop', 'buddy-squish')
    el.style.animationDelay = ''
  }
  el.addEventListener('pointerenter', enter)
  el.addEventListener('click', click)
  el.addEventListener('animationend', end)
  return () => {
    el.classList.remove('buddy-play')
    el.removeEventListener('pointerenter', enter)
    el.removeEventListener('click', click)
    el.removeEventListener('animationend', end)
    window.clearTimeout(play.get(el)?.timer)
  }
}
