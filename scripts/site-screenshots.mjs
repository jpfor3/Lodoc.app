// The About page's screenshots (the Overview, a note with the block menu open, a board), in light and dark, taken from
// the running app with the same sample notes every time. In the Friendly style without the Gradient, so the pictures
// stay calm on their stage.
//
//   npm run dev                                   (the app, on http://localhost:5173)
//   npm run screenshots:site [-- app url]         (in another terminal)
//
// It drives a Chromium through the DevTools protocol, so it needs no extra package: set CHROME to its path, or it
// uses Playwright's Chromium if one is installed. It uses a profile of its own, so your notes are never touched.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

const APP = process.argv[2] ?? 'http://localhost:5173/'
// OUT: another folder to write them to (with about/ and docs/img/ in it), to look at them first
const SITE = process.env.OUT ?? resolve(import.meta.dirname, '../site/public')
const SHOTS = [
  { name: 'overview', file: 'about/overview', hash: '#/' },
  { name: 'editor', file: 'docs/img/editor', hash: '#/note/shot-plan', slashMenu: true },
  { name: 'board', file: 'docs/img/board', hash: '#/board/shot-board' },
]

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME
  const roots = [join(homedir(), 'AppData/Local/ms-playwright'), join(homedir(), '.cache/ms-playwright'), join(homedir(), 'Library/Caches/ms-playwright')]
  for (const root of roots) {
    if (!existsSync(root)) continue
    for (const dir of readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()) {
      for (const exe of ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']) {
        if (existsSync(join(root, dir, exe))) return join(root, dir, exe)
      }
    }
  }
  throw new Error('No Chromium found: set CHROME to its path')
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const profile = mkdtempSync(join(tmpdir(), 'lodoc-shots-'))
const port = 9300 + Math.floor(Math.random() * 600)
const chrome = spawn(findChrome(), ['--headless=new', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' })

let target
for (let i = 0; i < 100 && !target; i++) {
  try {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')
  } catch {}
  if (!target) await wait(100)
}
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let nextId = 0
const pending = new Map()
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m)
    pending.delete(m.id)
  }
})
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++nextId
    pending.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)))
    ws.send(JSON.stringify({ id, method, params }))
  })
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}

/** Runs in the page: empties the database and fills it with the sample notes, folders and board */
async function seed(theme) {
  const { db } = await import('/src/db/db.ts')
  const { samplePicture } = await import('/src/gallery/samples.ts')
  const now = Date.now()
  const hour = 3600_000
  const t = (text, styles = {}) => ({ type: 'text', text, styles })
  const line = (type, text, props = {}) => ({ id: crypto.randomUUID(), type, props, content: typeof text === 'string' ? [t(text)] : text, children: [] })
  const note = (id, title, content, extra = {}) => ({ id, title, content, folderId: null, order: 0, favorite: false, pinned: false, tags: [], createdAt: now - 96 * hour, updatedAt: now - 3 * hour, ...extra })

  await Promise.all(db.tables.map((table) => table.clear()))
  await db.folders.bulkAdd([
    { id: 'shot-work', name: 'Work', parentId: null, order: 0, createdAt: now - 200 * hour },
    { id: 'shot-launch', name: 'Product launch', parentId: 'shot-work', order: 0, createdAt: now - 150 * hour },
    { id: 'shot-home', name: 'Home', parentId: null, order: 1, createdAt: now - 200 * hour },
    { id: 'shot-travel', name: 'Travel', parentId: null, order: 2, createdAt: now - 200 * hour },
    { id: 'shot-reading', name: 'Reading', parentId: null, order: 3, createdAt: now - 200 * hour },
  ])
  const lofoten = await samplePicture('lofoten')
  const sunset = await samplePicture('sunset')
  await db.assets.bulkAdd([
    { id: 'shot-lofoten', blob: lofoten, mimeType: 'image/png', name: 'lofoten.png', width: 640, height: 480, createdAt: now },
    { id: 'shot-sunset', blob: sunset, mimeType: 'image/png', name: 'reine.png', width: 640, height: 480, createdAt: now },
  ])
  await db.notes.bulkAdd([
    note(
      'shot-plan',
      'Launch plan',
      [
        line('heading', 'Goals', { level: 2 }),
        line('bulletListItem', [t('Ship the new onboarding to everyone by '), t('November 14', { bold: true })]),
        line('bulletListItem', 'Halve the time to the first note'),
        line('heading', 'Timeline', { level: 2 }),
        line('numberedListItem', 'Freeze the copy'),
        line('numberedListItem', 'Beta for 200 people'),
        line('numberedListItem', 'Launch post and newsletter'),
        line('heading', 'Open questions', { level: 2 }),
        line('checkListItem', 'Pricing page wording', { checked: true }),
        line('checkListItem', 'Who writes the release notes?'),
        line('paragraph', ''),
        line('quote', 'Calm and clear is better than fast.'),
      ],
      { folderId: 'shot-launch', cover: { gradient: 'sunrise' }, tags: ['launch', 'work'], updatedAt: now - 60_000 },
    ),
    note(
      'shot-sync',
      'Weekly sync, Oct 27',
      [
        line('heading', 'Agenda', { level: 3 }),
        line('bulletListItem', 'Beta feedback'),
        line('bulletListItem', 'Hiring update'),
        line('heading', 'Action items', { level: 3 }),
        line('checkListItem', 'Send the beta survey', { checked: true }),
        line('checkListItem', 'Book the room for the offsite', { checked: true }),
        line('checkListItem', 'Draft the launch post'),
        line('checkListItem', 'Pick the beta group'),
      ],
      { folderId: 'shot-work', order: 3, cover: { gradient: 'lagoon' }, tags: ['meetings'], updatedAt: now - 22 * hour },
    ),
    note('shot-interview', 'Interview questions', [line('bulletListItem', 'What do you write down every day?')], {
      folderId: 'shot-work',
      order: 2,
      cover: { gradient: 'midnight' },
      updatedAt: now - 30 * hour,
    }),
    note(
      'shot-trip',
      'Trip to Lofoten',
      [
        line('paragraph', 'Late June, when the sun never sets. Fly to Bodø, then the ferry to Moskenes.'),
        line('checkListItem', 'Book the cabin', { checked: true }),
        line('checkListItem', 'Rain gear'),
      ],
      { folderId: 'shot-travel', favorite: true, cover: { assetId: 'shot-lofoten' }, tags: ['travel'], updatedAt: now - 5 * hour },
    ),
    note(
      'shot-pasta',
      'Pasta al limone',
      [line('paragraph', 'Serves 2. Fifteen minutes, start to finish.'), line('heading', 'Ingredients', { level: 3 }), line('bulletListItem', '200 g spaghetti')],
      { folderId: 'shot-home', favorite: true, cover: { illustration: 'shopping' }, tags: ['home'], updatedAt: now - 8 * hour },
    ),
    note(
      'shot-books',
      'Books to read',
      [
        line('bulletListItem', 'The Design of Everyday Things, Don Norman'),
        line('bulletListItem', 'Four Thousand Weeks, Oliver Burkeman'),
        line('bulletListItem', 'The Overstory, Richard Powers'),
        line('bulletListItem', 'Piranesi, Susanna Clarke'),
      ],
      { folderId: 'shot-reading', favorite: true, cover: { gradient: 'lavender' }, tags: ['reading'], updatedAt: now - 12 * hour },
    ),
    note(
      'shot-overview',
      'Scratchpad',
      [
        line('heading', 'This week', { level: 3 }),
        line('checkListItem', 'Launch plan review on Thursday', { checked: true }),
        line('checkListItem', 'Book the ferry'),
        line('checkListItem', 'Call mum on Sunday'),
      ],
      { overview: true, updatedAt: now - 2 * hour },
    ),
  ])
  await db.boards.add({
    id: 'shot-board',
    title: 'Launch board',
    folderId: 'shot-work',
    createdAt: now - 96 * hour,
    updatedAt: now - hour,
    viewport: { x: 41, y: 105, zoom: 0.8 },
    nodes: [
      { id: 'week', type: 'frame', title: 'This week', x: 0, y: 0, width: 618, height: 416 },
      { id: 'next', type: 'frame', title: 'Next', x: 680, y: 0, width: 338, height: 416 },
      { id: 'plan', type: 'note', noteId: 'shot-plan', x: 29, y: 60, width: 258, height: 333 },
      { id: 'sync', type: 'note', noteId: 'shot-sync', x: 330, y: 60, width: 258, height: 333 },
      { id: 'interview', type: 'note', noteId: 'shot-interview', view: 'cover', x: 720, y: 60, width: 258, height: 188 },
      { id: 'ask', type: 'text', text: 'Ask Sam about the copy deck before Friday', size: 's', x: 728, y: 296, width: 240, height: 60 },
      { id: 'beta', type: 'text', text: 'Beta starts Monday', size: 'l', x: 39, y: 495, width: 420, height: 70 },
      { id: 'reine', type: 'image', assetId: 'shot-sunset', alt: 'Offsite in Reine', style: 'polaroid', x: 535, y: 455, width: 248, height: 229 },
    ],
    edges: [
      { id: 'plan-sync', source: 'plan', target: 'sync', label: 'then' },
      { id: 'sync-interview', source: 'sync', target: 'interview' },
    ],
  })

  localStorage.clear()
  localStorage.setItem('theme', theme)
  localStorage.setItem('localnotes:appearance', JSON.stringify({ style: 'friendly', gradient: false, sidebar: 'connected', motion: 'reduce' }))
  localStorage.setItem('localnotes:firstSteps', JSON.stringify({ done: [], hidden: true }))
  localStorage.setItem('localnotes:expanded', JSON.stringify(['shot-work', 'shot-launch']))
  localStorage.setItem('localnotes:collapsedSections', JSON.stringify({ recent: true }))
  localStorage.setItem('localnotes:lastExport', String(now - 50 * hour))
  localStorage.setItem('localnotes:toastHintSeen', '1')
}

/** Clicks into the empty line of the note and types "/", so the block menu opens there */
async function openSlashMenu() {
  const box = await evaluate(`(() => {
    const empty = [...document.querySelectorAll('.bn-block-content[data-content-type="paragraph"]')].find((el) => !el.textContent.trim())
    // Scrolled so the empty line sits low on the screen, with room for the menu under it
    let scroller = empty.parentElement
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight && getComputedStyle(scroller).overflowY !== 'visible')) scroller = scroller.parentElement
    ;(scroller ?? document.scrollingElement).scrollTop += empty.getBoundingClientRect().top - 555
    const r = empty.getBoundingClientRect()
    return { x: r.left + 10, y: r.top + r.height / 2 }
  })()`)
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 })
  await wait(200)
  await send('Input.insertText', { text: '/' })
  await wait(600)
}

try {
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 2, mobile: false })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  for (const theme of ['light', 'dark']) {
    // Filled from a page of the same origin that isn't the app, so no open app writes its own state in between
    await send('Page.navigate', { url: new URL('favicon-32x32.png', APP).href })
    await wait(500)
    await evaluate(`(${seed})(${JSON.stringify(theme)})`)
    for (const shot of SHOTS) {
      // Through a blank page, so each view loads afresh instead of only changing the hash
      await send('Page.navigate', { url: 'about:blank' })
      await wait(200)
      await send('Page.navigate', { url: new URL(shot.hash, APP).href })
      await wait(3000)
      if (shot.slashMenu) await openSlashMenu()
      const { data } = await send('Page.captureScreenshot', { format: 'png' })
      const out = join(SITE, `${shot.file}-${theme}.png`)
      mkdirSync(dirname(out), { recursive: true })
      writeFileSync(out, Buffer.from(data, 'base64'))
      console.log('saved', out)
    }
  }
} finally {
  ws.close()
  chrome.kill()
  await wait(300)
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 })
}
