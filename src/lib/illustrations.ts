import { BUDDY_FILLS, BUDDY_INK, buddyMarkup, type BuddyColor, type BuddyFace, type BuddyShape } from './buddies'

// Illustrated covers: small scenes with buddies (lib/buddies.ts), as an alternative to the gradients. Drawn here as
// SVG in a 960 × 320 box and cropped to fill whatever shows them (the wide banner above a note, a card, a small
// square), so what matters sits in the middle: the buddies and their thing between x 320 and 640, the rest around it.
// The scenery's colours are variables (index.css, .cover-illustration) with a darker set for dark mode; the buddies
// and the things they hold keep their own colours, like everywhere else. Ids are stored in notes, so never reuse or
// rename one (names and drawings may change).

const W = 960
const H = 320

/** A colour of the scenery (index.css) */
const v = (name: string) => `style="fill:var(--ill-${name})"`
/** The ink outline every object has, sticker-like like the buddies */
const ink = (width = 2.6) => `stroke="${BUDDY_INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`
const fill = (color: BuddyColor) => `fill="${BUDDY_FILLS[color]}"`

/** A buddy of `size` with its top left corner at x, y, turned by `turn` degrees about its middle */
function buddy(shape: BuddyShape, color: BuddyColor, face: BuddyFace, x: number, y: number, size: number, turn = 0) {
  const s = size / 40
  return `<g transform="translate(${x} ${y}) rotate(${turn} ${size / 2} ${size / 2}) scale(${s})">${buddyMarkup(shape, color, face, true)}</g>`
}

/** A four-pointed sparkle around x, y */
function sparkle(x: number, y: number, size: number, color: string) {
  const s = size / 12
  return `<path transform="translate(${x - size / 2} ${y - size / 2}) scale(${s})" d="M6 0 Q6.8 5.2 12 6 Q6.8 6.8 6 12 Q5.2 6.8 0 6 Q5.2 5.2 6 0 Z" ${color}/>`
}

/** Between a scene's background (the whole box: sky, sea, floor) and what stands in front of it (drawn a little
    smaller, toward the middle, so a wide banner shows it whole) */
const FRONT = '<!--front-->'

/** A little shine on a shape, a short white stroke */
const gloss = (d: string, width = 3) => `<path d="${d}" fill="none" stroke="white" stroke-opacity="0.6" stroke-width="${width}" stroke-linecap="round"/>`

/** A soft round shadow under something standing on the ground */
const shadow = (cx: number, cy: number, rx: number) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.12}" ${v('shade')}/>`

// ── The scenes ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Three buddies riding in a shopping cart, between shelves of jars */
function shopping() {
  const shelf = (x: number) => {
    const jars = [0, 1, 2, 3]
      .map((i) => {
        const colors: BuddyColor[] = ['peach', 'mint', 'sky', 'rose']
        const jx = x + 18 + i * 44
        return `<rect x="${jx}" y="66" width="32" height="40" rx="9" ${fill(colors[(i + x) % 4])} ${ink(2.2)}/><rect x="${jx + 4}" y="58" width="24" height="10" rx="3" ${v('paper')} ${ink(2.2)}/>` +
          gloss(`M${jx + 8} 76 V90`, 2.6) +
          `<circle cx="${jx + 16 - 2}" cy="${146}" r="13" ${fill(colors[(i + x + 2) % 4])} ${ink(2.2)}/><circle cx="${jx + 30 - 4}" cy="${150}" r="9" ${fill(colors[(i + x + 1) % 4])} ${ink(2.2)}/>`
      })
      .join('')
    return `<g>${jars}<rect x="${x}" y="106" width="200" height="9" rx="4.5" ${v('wood')} ${ink(2.2)}/><rect x="${x}" y="160" width="200" height="9" rx="4.5" ${v('wood')} ${ink(2.2)}/></g>`
  }
  // The basket's wires, spread evenly from its top edge (380 to 622) to its bottom (398 to 598)
  const wires = [1, 2, 3, 4, 5, 6]
    .map((i) => `<path d="M${(380 + (i * 242) / 7).toFixed(1)} 153 L${(398 + (i * 200) / 7).toFixed(1)} 233" stroke="var(--ill-line)" stroke-width="2.6" stroke-linecap="round"/>`)
    .join('')
  return (
    `<rect width="${W}" height="${H}" ${v('butter')}/>` +
    `<rect y="262" width="${W}" height="58" ${v('butter-deep')}/>` +
    shelf(40) +
    shelf(720) +
    FRONT +
    shadow(490, 280, 150) +
    // What sticks out behind them: a baguette and a leek
    `<rect x="560" y="52" width="26" height="120" rx="13" transform="rotate(24 573 112)" fill="oklch(0.84 0.09 70)" ${ink()}/>` +
    `<path d="M582 70 l-8 -12 M588 92 l-8 -12" stroke="${BUDDY_INK}" stroke-width="2.5" stroke-linecap="round"/>` +
    `<path d="M392 150 C380 110 368 86 352 72 C372 80 388 100 398 128 C398 98 404 76 418 62 C414 92 410 120 410 150 Z" ${fill('green')} ${ink()}/>` +
    buddy('dot', 'sky', 'happy', 404, 92, 78, -6) +
    buddy('peak', 'peach', 'wink', 470, 78, 84) +
    buddy('bloom', 'mint', 'glad', 538, 96, 72, 8) +
    // The cart: basket in front of them, handle, frame and wheels
    `<path d="M380 150 L622 150 L598 236 L398 236 Z" ${v('paper')} ${ink()}/>` +
    wires +
    `<path d="M390 192 L610 192" stroke="var(--ill-line)" stroke-width="2.6" stroke-linecap="round"/>` +
    `<path d="M380 150 L622 150 L598 236 L398 236 Z" fill="none" ${ink()}/>` +
    `<path d="M622 150 L640 112 L684 112" fill="none" ${ink(3.4)}/>` +
    `<path d="M398 236 L390 256 L604 256" fill="none" ${ink(3.4)}/>` +
    `<circle cx="414" cy="266" r="13" fill="${BUDDY_INK}"/><circle cx="414" cy="266" r="5" ${v('paper')}/>` +
    `<circle cx="584" cy="266" r="13" fill="${BUDDY_INK}"/><circle cx="584" cy="266" r="5" ${v('paper')}/>` +
    sparkle(690, 70, 22, fill('yellow')) +
    sparkle(300, 64, 16, fill('rose'))
  )
}

/** Two buddies in front of a big calendar page, one day ringed */
function calendar() {
  const days = Array.from({ length: 21 }, (_, i) => {
    const col = i % 7
    const row = Math.floor(i / 7)
    const x = 322 + col * 40
    const y = 128 + row * 44
    return `<rect x="${x}" y="${y}" width="28" height="28" rx="8" ${v('line')}/>`
  }).join('')
  return (
    `<rect width="${W}" height="${H}" ${v('lilac')}/>` +
    // A wall of soft dots behind
    Array.from({ length: 9 }, (_, i) => `<circle cx="${60 + i * 110}" cy="${i % 2 ? 270 : 52}" r="${i % 3 ? 10 : 16}" ${v('lilac-deep')}/>`).join('') +
    FRONT +
    shadow(460, 292, 190) +
    `<rect x="300" y="52" width="316" height="230" rx="20" ${v('paper')} ${ink()}/>` +
    `<path d="M300 104 L300 72 Q300 52 320 52 L596 52 Q616 52 616 72 L616 104 Z" ${fill('rose')} ${ink()}/>` +
    gloss('M318 66 Q320 62 328 62') +
    `<rect x="356" y="36" width="12" height="34" rx="6" fill="${BUDDY_INK}"/><rect x="548" y="36" width="12" height="34" rx="6" fill="${BUDDY_INK}"/>` +
    days +
    // Today: a butter dot; the big day: ringed
    `<rect x="402" y="172" width="28" height="28" rx="8" ${fill('butter')}/>` +
    `<ellipse cx="536" cy="230" rx="24" ry="22" fill="none" stroke="${BUDDY_FILLS.red}" stroke-width="4" transform="rotate(-8 536 230)"/>` +
    buddy('arch', 'butter', 'happy', 580, 168, 104) +
    // A pencil, held up by the arch
    `<g transform="rotate(32 690 150)"><rect x="680" y="100" width="20" height="92" rx="4" ${fill('yellow')} ${ink(2.2)}/><path d="M680 192 L690 214 L700 192 Z" fill="oklch(0.86 0.05 70)" ${ink(2.2)}/><path d="M686 206 L690 214 L694 206 Z" fill="${BUDDY_INK}"/></g>` +
    buddy('dot', 'sky', 'glad', 230, 196, 82, -8) +
    sparkle(256, 92, 22, fill('butter')) +
    sparkle(724, 74, 18, fill('rose')) +
    sparkle(206, 160, 12, fill('lilac'))
  )
}

/** A board of notes in three columns; one buddy brings another note, another is pinned to the top */
function board() {
  const note = (x: number, y: number, color: BuddyColor, turn: number) =>
    `<g transform="rotate(${turn} ${x + 48} ${y + 22})"><rect x="${x}" y="${y}" width="96" height="44" rx="8" ${fill(color)} ${ink(2.2)}/><path d="M${x + 14} ${y + 17} H${x + 70} M${x + 14} ${y + 28} H${x + 52}" stroke="${BUDDY_INK}" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round"/></g>`
  return (
    `<rect width="${W}" height="${H}" ${v('mint')}/>` +
    `<path d="M0 270 Q240 240 480 262 T960 250 V320 H0 Z" ${v('mint-deep')}/>` +
    FRONT +
    shadow(480, 296, 230) +
    `<rect x="244" y="42" width="472" height="238" rx="22" ${v('paper')} ${ink()}/>` +
    // Column headings and dividers
    [0, 1, 2].map((c) => `<rect x="${268 + c * 152}" y="62" width="${c === 1 ? 64 : 80}" height="14" rx="7" ${v('line')}/>`).join('') +
    `<path d="M398 62 V262 M550 62 V262" stroke="var(--ill-line)" stroke-width="3" stroke-linecap="round"/>` +
    note(266, 92, 'butter', -3) +
    note(270, 150, 'peach', 2) +
    note(420, 96, 'sky', 2) +
    note(572, 92, 'lilac', -2) +
    note(576, 148, 'mint', 3) +
    note(568, 204, 'rose', -1) +
    // Bringing the next note: held up above its head
    buddy('pebble', 'lilac', 'happy', 410, 186, 96, -4) +
    `<g transform="rotate(-10 458 166)"><rect x="410" y="146" width="96" height="44" rx="8" ${fill('butter')} ${ink(2.2)}/><path d="M424 163 H480 M424 174 H462" stroke="${BUDDY_INK}" stroke-opacity="0.45" stroke-width="3" stroke-linecap="round"/></g>` +
    // Peeking over the board's edge
    buddy('dot', 'peach', 'wink', 650, 4, 60, 10) +
    buddy('block', 'sky', 'glad', 160, 196, 78, -6) +
    sparkle(206, 74, 20, fill('butter')) +
    sparkle(782, 150, 16, fill('sky'))
  )
}

/** Half of a swim ring around (631, 196): an ink edge, the red tube, and on the front half white stripes */
const ringHalf = (d: string, front = false) =>
  `<path d="${d}" fill="none" stroke="${BUDDY_INK}" stroke-width="17" stroke-linecap="round"/>` +
  `<path d="${d}" fill="none" stroke="${BUDDY_FILLS.red}" stroke-width="12" stroke-linecap="round"/>` +
  (front
    ? `<path d="${d}" fill="none" stroke="${BUDDY_FILLS.paper}" stroke-width="12" stroke-dasharray="11 18" stroke-dashoffset="-14"/>` +
      `<path d="M598 204 Q612 209 628 210" fill="none" stroke="white" stroke-opacity="0.55" stroke-width="2.6" stroke-linecap="round"/>`
    : '')

/** A day at the beach: sun, sea, an umbrella, one buddy in sunglasses and one floating in a ring */
function beach() {
  return (
    `<rect width="${W}" height="${H}" ${v('sky')}/>` +
    `<circle cx="772" cy="82" r="64" ${v('cloud')} opacity="0.5"/>` +
    `<circle cx="772" cy="82" r="46" ${v('sun')}/>` +
    // Clouds and two gulls
    `<path d="M120 92 a22 22 0 0 1 40 -10 a26 26 0 0 1 46 8 a18 18 0 0 1 4 34 H124 a18 18 0 0 1 -4 -32 Z" ${v('cloud')}/>` +
    `<path d="M600 60 a16 16 0 0 1 30 -6 a20 20 0 0 1 34 6 a13 13 0 0 1 2 25 H604 a13 13 0 0 1 -4 -25 Z" ${v('cloud')}/>` +
    `<path d="M300 70 q8 -8 16 0 q8 -8 16 0 M352 96 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="${BUDDY_INK}" stroke-width="2.5" stroke-linecap="round"/>` +
    // The sea, with a few waves, and a buddy in a swim ring
    `<rect y="160" width="${W}" height="90" ${v('sea')}/>` +
    `<path d="M80 186 q12 -8 24 0 q12 -8 24 0 M760 200 q12 -8 24 0 q12 -8 24 0 M220 216 q10 -7 20 0 q10 -7 20 0" fill="none" ${v('paper').replace('fill', 'stroke')} stroke-width="3" stroke-linecap="round"/>` +
    // Sand, a towel, the umbrella and a buddy in sunglasses
    `<path d="M0 238 Q240 218 480 234 T960 226 V320 H0 Z" ${v('sand')}/>` +
    FRONT +
    // A buddy in a swim ring: the ring's back half behind it, its front half (striped) in front, a wave over that
    ringHalf('M581 196 A50 15 0 0 1 681 196') +
    buddy('bloom', 'mint', 'happy', 596, 132, 70) +
    ringHalf('M581 196 A50 15 0 0 0 681 196', true) +
    `<path d="M566 214 q14 -7 28 0 q14 -7 28 0 q14 -7 28 0 q14 -7 28 0" fill="none" style="stroke:var(--ill-paper)" stroke-width="3" stroke-linecap="round"/>` +
    `<rect x="356" y="240" width="190" height="42" rx="8" transform="rotate(-4 451 261)" ${fill('sky')} ${ink(2.2)}/>` +
    `<path d="M382 242 V280 M406 241 V279" stroke="${BUDDY_FILLS.paper}" stroke-width="8" transform="rotate(-4 451 261)"/>` +
    `<path d="M346 120 L362 290" ${ink(3.4)}/>` +
    `<path d="M262 132 Q338 52 432 110 Q408 108 392 124 Q376 112 352 120 Q334 110 314 122 Q290 116 262 132 Z" ${fill('rose')} ${ink()}/>` +
    `<path d="M352 120 Q350 90 343 74 M314 122 Q322 92 343 74 M392 124 Q378 94 343 74" fill="none" ${ink(2.2)}/>` +
    buddy('dot', 'peach', 'happy', 410, 184, 92) +
    // Sunglasses over its eyes (eyes at 15 and 25 of 40, on 19)
    `<g transform="translate(410 184) scale(2.3)"><rect x="10.2" y="15.6" width="9.6" height="6.8" rx="3" fill="${BUDDY_INK}"/><rect x="20.2" y="15.6" width="9.6" height="6.8" rx="3" fill="${BUDDY_INK}"/><path d="M19.6 17.6 H20.4" stroke="${BUDDY_INK}" stroke-width="1.4"/><path d="M12 17.2 l2 -0.8" stroke="${BUDDY_FILLS.paper}" stroke-width="0.9" stroke-linecap="round"/></g>` +
    // A shell and a starfish
    `<path d="M640 266 l6 -14 l6 14 l14 2 l-11 8 l4 14 l-13 -8 l-13 8 l4 -14 l-11 -8 Z" ${fill('peach')} ${ink(2.2)}/>` +
    // A fan shell
    `<path d="M248 280 Q248 256 266 252 Q284 256 284 280 Q266 286 248 280 Z" ${fill('rose')} ${ink(2.2)}/>` +
    `<path d="M266 283 L256 262 M266 283 L266 256 M266 283 L276 262" fill="none" stroke="${BUDDY_INK}" stroke-opacity="0.5" stroke-width="2" stroke-linecap="round"/>`
  )
}

/** A buddy reading on a stack of books, a friend and a plant beside it */
function reading() {
  const book = (x: number, y: number, w: number, color: BuddyColor, turn = 0) =>
    `<g transform="rotate(${turn} ${x + w / 2} ${y + 17})"><rect x="${x}" y="${y}" width="${w}" height="34" rx="6" ${fill(color)} ${ink()}/><rect x="${x + w - 26}" y="${y + 6}" width="18" height="22" rx="3" ${v('paper')}/><path d="M${x + 16} ${y + 17} H${x + w * 0.45}" stroke="${BUDDY_INK}" stroke-opacity="0.5" stroke-width="3" stroke-linecap="round"/>${gloss(`M${x + 8} ${y + 7} H${x + 30}`, 2.4)}</g>`
  return (
    `<rect width="${W}" height="${H}" ${v('peach')}/>` +
    // A window with a round top, far behind
    `<path d="M640 260 V110 a74 74 0 0 1 148 0 V260 Z" ${v('peach-deep')}/>` +
    `<path d="M120 260 V140 a58 58 0 0 1 116 0 V260 Z" ${v('peach-deep')}/>` +
    `<rect y="262" width="${W}" height="58" ${v('peach-floor')}/>` +
    FRONT +
    shadow(450, 284, 150) +
    book(352, 246, 196, 'sky', 1) +
    book(366, 212, 168, 'lilac', -2) +
    book(358, 178, 180, 'mint', 1.5) +
    buddy('block', 'butter', 'happy', 398, 92, 92) +
    // The open book in its hands
    `<path d="M392 148 Q420 132 446 146 Q472 132 500 148 L500 186 Q472 172 446 184 Q420 172 392 186 Z" ${v('paper')} ${ink()}/>` +
    `<path d="M446 146 V184 M404 156 Q420 150 436 158 M456 158 Q472 150 488 156 M404 166 Q420 160 436 168" fill="none" stroke="${BUDDY_INK}" stroke-opacity="0.45" stroke-width="2.5" stroke-linecap="round"/>` +
    // A friend leaning in, and a plant
    buddy('pebble', 'rose', 'glad', 560, 196, 76, 10) +
    `<path d="M282 214 Q262 170 238 156 Q270 160 288 196 Q286 150 300 126 Q308 170 298 214 Z" ${fill('green')} ${ink(2.2)}/>` +
    `<path d="M300 214 Q320 178 348 168 Q328 196 312 216 Z" ${fill('green')} ${ink(2.2)}/>` +
    `<path d="M264 212 H334 L324 272 Q323 280 315 280 H283 Q275 280 274 272 Z" ${fill('peach')} ${ink()}/>` +
    // Little notes flying up from the page
    `<path d="M520 104 q6 -10 14 -4 M540 78 q8 -8 14 0" fill="none" ${ink(2.2)}/>` +
    sparkle(560, 52, 18, fill('butter')) +
    sparkle(344, 70, 14, fill('sky'))
  )
}

/** A sleepy "z", drawn (not a font's) with its top left at x, y */
const zz = (x: number, y: number, size: number) =>
  `<path d="M${x} ${y} h${size} l${-size} ${size} h${size}" fill="none" stroke="${BUDDY_FILLS.paper}" stroke-width="${(size * 0.24).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round"/>`

/** Night: a moon, stars, and buddies asleep on a hill (one still awake, looking up) */
function night() {
  const stars = [
    [96, 62, 16], [210, 118, 10], [300, 48, 14], [430, 86, 10], [540, 40, 18], [628, 104, 10], [860, 64, 14], [900, 150, 10], [150, 170, 10],
    [380, 58, 12], [476, 30, 10], [604, 60, 12],
  ]
    .map(([x, y, s]) => sparkle(x, y, s, `fill="${BUDDY_FILLS.butter}"`))
    .join('')
  return (
    `<rect width="${W}" height="${H}" ${v('night')}/>` +
    stars +
    // The moon: a crescent
    `<path d="M752 54 a52 52 0 1 0 54 80 a42 42 0 1 1 -54 -80 Z" fill="${BUDDY_FILLS.butter}" ${ink(2.2)}/>` +
    // Hills
    `<path d="M0 250 Q180 190 380 236 Q560 270 760 214 Q880 184 960 210 V320 H0 Z" ${v('hill-far')}/>` +
    `<path d="M0 290 Q200 240 470 226 Q720 216 960 280 V320 H0 Z" ${v('hill')}/>` +
    FRONT +
    buddy('arch', 'sky', 'calm', 350, 148, 98, -4) +
    buddy('bloom', 'lilac', 'calm', 438, 166, 84, 6) +
    buddy('dot', 'peach', 'happy', 514, 142, 90, -10) +
    // Zzz from the sleepy ones
    zz(366, 116, 16) +
    zz(388, 92, 11) +
    zz(462, 140, 11)
  )
}

export const COVER_ILLUSTRATIONS = [
  { id: 'shopping', name: 'Shopping', draw: shopping },
  { id: 'calendar', name: 'Calendar', draw: calendar },
  { id: 'board', name: 'Board', draw: board },
  { id: 'beach', name: 'Beach', draw: beach },
  { id: 'reading', name: 'Reading', draw: reading },
  { id: 'night', name: 'Night', draw: night },
] as const

export type Illustration = (typeof COVER_ILLUSTRATIONS)[number]

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

/** The illustration with this id; an unknown one (e.g. from a newer version) falls back to one picked from the id */
export function illustrationById(id: string): Illustration {
  return COVER_ILLUSTRATIONS.find((i) => i.id === id) ?? COVER_ILLUSTRATIONS[hash(id) % COVER_ILLUSTRATIONS.length]
}

const drawn = new Map<string, string>()

/** The inner markup of an illustration, for an <svg viewBox="0 0 960 320"> (drawn once, then kept) */
export function illustrationMarkup(id: string) {
  const ill = illustrationById(id)
  let markup = drawn.get(ill.id)
  if (!markup) {
    const [back, front = ''] = ill.draw().split(FRONT)
    markup = `${back}<g transform="translate(480 165) scale(0.82) translate(-480 -165)">${front}</g>`
    drawn.set(ill.id, markup)
  }
  return markup
}

export const ILLUSTRATION_VIEWBOX = `0 0 ${W} ${H}`
