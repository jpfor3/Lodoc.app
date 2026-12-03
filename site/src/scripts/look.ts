import { APPEARANCE_KEY, applyAppearance, readAppearance } from '../../../src/lib/appearance'
import { followThemeColor } from '../../../src/lib/theme-color'
import { SITE_LOOK } from '../lib/site-look'
import { followTheme } from './theme'

// Every page of the website in its own look (lib/site-look.ts), with the reader's Contrast and Motion from the app.
// The inline script in Base.astro sets it all before the first paint; this runs the app's own applyAppearance on top,
// which also follows the system's contrast and motion settings.
const show = () => {
  const { contrast, motion } = readAppearance()
  applyAppearance({ ...SITE_LOOK, contrast, motion })
}

show()
followTheme()
// The phone's status bar in the page's colour, dark mode included
followThemeColor()
// Contrast or Motion changed in the app in another tab
window.addEventListener('storage', (e) => {
  if (e.key === APPEARANCE_KEY) show()
})
