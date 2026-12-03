import { useState } from 'react'
import { useAssetUrl } from '@/hooks/useAssetUrl'
import type { ResolvedCover } from '@/lib/cover'
import { gradientById, gradientStyle } from '@/lib/gradients'
import { ILLUSTRATION_VIEWBOX, illustrationMarkup } from '@/lib/illustrations'
import { cn } from '@/lib/utils'

/** A note's cover (image, gradient or illustration), cropped to fill its box. Decorative, so it has no alt text. */
export function NoteCover({ cover, className }: { cover: ResolvedCover; className?: string }) {
  if (cover.kind === 'image') return <ImageCover assetId={cover.assetId} className={className} />
  if (cover.kind === 'illustration') return <IllustrationCover id={cover.id} className={className} />
  return <GradientCover id={cover.id} className={className} />
}

/**
 * An illustrated scene (lib/illustrations.ts), cropped to fill its box with the buddies in the middle. `grain`: the
 * covers' fine grain on top (illustrations.css); off for the small swatches in the cover menu.
 */
export function IllustrationCover({ id, grain = true, className }: { id: string; grain?: boolean; className?: string }) {
  return (
    <div aria-hidden data-testid="cover-illustration" className={cn('relative overflow-hidden', grain && 'cover-grain', className)}>
      <svg
        viewBox={ILLUSTRATION_VIEWBOX}
        preserveAspectRatio="xMidYMid slice"
        className="cover-illustration block size-full"
        // Static markup from lib/illustrations.ts, no user content
        dangerouslySetInnerHTML={{ __html: illustrationMarkup(id) }}
      />
    </div>
  )
}

/** A gradient cover; a new gradient fades in over the old one (.joy-fade-out in index.css) */
function GradientCover({ id, className }: { id: string; className?: string }) {
  const [shown, setShown] = useState(id)
  const [previous, setPrevious] = useState<string | null>(null)
  // Derived during render (the documented way): remember what was there when the gradient changes
  if (id !== shown) {
    setPrevious(shown)
    setShown(id)
  }
  return (
    <div
      data-testid="cover-gradient"
      className={cn('cover-gradient cover-grain relative overflow-hidden', className)}
      style={gradientStyle(gradientById(shown))}
    >
      {previous && (
        <div
          key={previous + shown}
          aria-hidden
          className="cover-gradient joy-fade-out absolute inset-0"
          style={gradientStyle(gradientById(previous))}
          onAnimationEnd={() => setPrevious(null)}
        />
      )}
    </div>
  )
}

function ImageCover({ assetId, className }: { assetId: string; className?: string }) {
  const url = useAssetUrl(assetId)
  return (
    <div className={cn('overflow-hidden bg-muted', className)}>
      {url && <img src={url} alt="" loading="lazy" draggable={false} className="size-full object-cover" />}
    </div>
  )
}
