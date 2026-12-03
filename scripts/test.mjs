// Runs the unit tests (vitest). On Windows a working folder with a lowercase drive letter (VS Code opens folders as
// c:\…) makes Node load Vitest twice, and every test file then fails with "Cannot read properties of undefined
// (reading 'config')". So Vitest is started in the same folder spelled with an uppercase drive letter.
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase())
const vitest = path.join(cwd, 'node_modules', 'vitest', 'vitest.mjs')
const run = spawnSync(process.execPath, [vitest, 'run', ...process.argv.slice(2)], { cwd, stdio: 'inherit' })
process.exit(run.status ?? 1)
