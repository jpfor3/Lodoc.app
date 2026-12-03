import { useEffect, useRef, type CSSProperties } from 'react'
import { bindBuddy } from '@/lib/buddy-play'
import { blinkDelay, buddyMarkup, type BuddyColor, type BuddyFace, type BuddyShape } from '@/lib/buddies'
import { burst } from '@/lib/joy'
import { cn } from '@/lib/utils'

/**
 * A small shape with a face (lib/buddies.ts) that blinks now and then. Decorative: hidden from screen readers.
 * `playful`: it hops when pointed at and can be poked (lib/buddy-play.ts), and comes back from ducking away with a
 * few sparks. For buddies standing on their own, not inside a control.
 */
export function Buddy({
  shape,
  color,
  face = 'happy',
  outline = false,
  playful = false,
  className,
}: {
  shape: BuddyShape
  color: BuddyColor
  face?: BuddyFace | null
  outline?: boolean
  playful?: boolean
  className?: string
}) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    if (!playful || !ref.current) return
    return bindBuddy(ref.current, (el) => {
      const box = el.getBoundingClientRect()
      burst(box.left + box.width / 2, box.top + box.height * 0.3, 6)
    })
  }, [playful])
  return (
    <svg
      ref={ref}
      aria-hidden
      viewBox="0 0 40 40"
      className={cn('buddy size-10 shrink-0', className)}
      style={{ '--blink-delay': blinkDelay(shape, color, face) } as CSSProperties}
      data-shape={shape}
      data-color={color}
      data-face={face ?? ''}
      data-outline={String(outline)}
      // Static markup from lib/buddies.ts, no user content
      dangerouslySetInnerHTML={{ __html: buddyMarkup(shape, color, face, outline) }}
    />
  )
}
