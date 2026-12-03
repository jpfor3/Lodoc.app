import { useStore, ViewportPortal } from '@xyflow/react'
import type { Guide } from './snap'

/** The lines showing what a dragged item lines up with (canvas coordinates; one screen pixel thick at any zoom) */
export function SnapGuides({ guides }: { guides: Guide[] }) {
  const zoom = useStore((s) => s.transform[2])
  if (!guides.length) return null
  const thickness = 1 / zoom
  return (
    <ViewportPortal>
      {guides.map((g) => (
        <div
          key={`${g.axis}${g.at}`}
          aria-hidden
          data-testid="board-snap-guide"
          className="board-snap-guide pointer-events-none absolute"
          style={
            g.axis === 'x'
              ? { left: g.at - thickness / 2, top: g.from, width: thickness, height: g.to - g.from }
              : { left: g.from, top: g.at - thickness / 2, width: g.to - g.from, height: thickness }
          }
        />
      ))}
    </ViewportPortal>
  )
}
