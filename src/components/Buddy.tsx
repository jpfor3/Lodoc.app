import { buddyMarkup, type BuddyColor, type BuddyFace, type BuddyShape } from '@/lib/buddies'
import { cn } from '@/lib/utils'

/** A small shape with a face (lib/buddies.ts). Decorative: hidden from screen readers. */
export function Buddy({
  shape,
  color,
  face = 'happy',
  outline = false,
  className,
}: {
  shape: BuddyShape
  color: BuddyColor
  face?: BuddyFace | null
  outline?: boolean
  className?: string
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 40"
      className={cn('size-10 shrink-0', className)}
      // Static markup from lib/buddies.ts, no user content
      dangerouslySetInnerHTML={{ __html: buddyMarkup(shape, color, face, outline) }}
    />
  )
}
