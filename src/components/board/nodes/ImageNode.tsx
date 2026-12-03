import { NodeResizer, NodeToolbar, Position, useStore, type NodeProps } from '@xyflow/react'
import { Captions, Image as ImageIcon, ImageOff, PanelBottom, Spline, Trash2 } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { BoardNode } from '@/db/schema'
import { useAssetUrl } from '@/hooks/useAssetUrl'
import { cn } from '@/lib/utils'
import { severalSelected, useBoard } from '../board-context'
import { BoardToolbar, ToolbarButton, ToolbarDivider } from '../BoardToolbar'
import { ConnectHandles } from '../ConnectHandles'
import type { BoardFlowNode } from '../flow'
import { tiltOf } from '../geometry'

type ImageItem = Extract<BoardNode, { type: 'image' }>

/**
 * An image from the assets table, resizable with its aspect ratio locked. Plain, or as a Polaroid: a white frame with
 * its caption (the image's description) in the deeper bottom, slightly tilted until it is selected.
 */
export function ImageNode({ id, data, selected }: NodeProps<BoardFlowNode>) {
  const { assetId, alt, style } = data as ImageItem
  const board = useBoard()
  const url = useAssetUrl(assetId)
  const polaroid = style === 'polaroid'
  const editing = board.editingId === id
  const several = useStore(severalSelected)

  const picture = url ? (
    <img src={url} alt={alt ?? ''} draggable={false} className={cn('h-full w-full select-none', polaroid ? 'object-cover' : 'object-fill')} />
  ) : (
    url === null && (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-muted text-xs text-muted-foreground">
        <ImageOff className="size-5" />
        Image missing
      </div>
    )
  )

  return (
    <>
      <NodeResizer
        isVisible={selected}
        keepAspectRatio
        minWidth={60}
        minHeight={60}
        onResizeStart={board.beginInteraction}
        onResizeEnd={(_, box) => board.resizeEnd(id, box)}
      />
      <NodeToolbar isVisible={selected && !editing && !several} position={Position.Top}>
        <BoardToolbar label="Image">
          <ToolbarButton label="Plain" icon={ImageIcon} pressed={!polaroid} onClick={() => board.setImageStyle(id, 'plain')} />
          <ToolbarButton label="Polaroid" icon={PanelBottom} pressed={polaroid} onClick={() => board.setImageStyle(id, 'polaroid')} />
          {polaroid && <ToolbarButton label="Caption" icon={Captions} onClick={() => board.setEditingId(id)} />}
          <ToolbarDivider />
          <ToolbarButton label="Connect to…" icon={Spline} onClick={() => board.connectFrom(id)} />
          <ToolbarButton label="Delete" icon={Trash2} onClick={() => board.removeNodes([id])} />
        </BoardToolbar>
      </NodeToolbar>
      <ConnectHandles />
      {polaroid ? (
        <div
          data-testid="board-image"
          className={cn('polaroid flex h-full w-full flex-col', selected ? 'outline-2 outline-offset-2 outline-ring/60' : 'polaroid-tilt')}
          style={{ '--tilt': tiltOf(id) } as CSSProperties}
        >
          <div className="min-h-0 flex-1 overflow-hidden">{picture}</div>
          {editing ? (
            // nodrag / nopan: typing and selecting text must not move the image or the canvas
            <input
              autoFocus
              defaultValue={alt ?? ''}
              aria-label="Caption"
              placeholder="Caption"
              className="polaroid-caption nodrag nopan w-full bg-transparent outline-none placeholder:text-[color-mix(in_oklch,currentColor_45%,transparent)]"
              onFocus={(e) => e.currentTarget.select()}
              onBlur={(e) => board.setImageCaption(id, e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
                else if (e.key === 'Escape') {
                  e.currentTarget.value = alt ?? ''
                  e.currentTarget.blur()
                }
              }}
            />
          ) : (
            <p className="polaroid-caption" onDoubleClick={() => board.setEditingId(id)}>
              {alt || (selected && <span className="opacity-45">Add a caption</span>)}
            </p>
          )}
        </div>
      ) : (
        <div data-testid="board-image" className={cn('board-image-plain h-full w-full overflow-hidden rounded-md', selected && 'ring-2 ring-ring/60')}>
          {picture}
        </div>
      )}
    </>
  )
}
