import { BaseEdge, EdgeLabelRenderer, useInternalNode, useReactFlow, type EdgeProps, type InternalNode } from '@xyflow/react'
import { ArrowLeftRight, Spline, Tag, Trash2 } from 'lucide-react'
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { cn } from '@/lib/utils'
import { useBoard } from './board-context'
import { BoardToolbar, ToolbarButton } from './BoardToolbar'
import type { BoardFlowEdge } from './flow'
import { curvedArrow, straightArrow, type Point, type Rect } from './geometry'

/**
 * The selected arrow's toolbar, label field and end grips lie above the items (a selected item is lifted to 1000):
 * on a short arrow they would otherwise be hidden under the items it joins
 */
const ON_TOP = 2000

function box(node: InternalNode): Rect {
  const { x, y } = node.internals.positionAbsolute
  return { x, y, width: node.measured.width ?? node.width ?? 0, height: node.measured.height ?? node.height ?? 0 }
}

type End = 'source' | 'target'

/** The item under the pointer that an arrow's end can be attached to (not the item at its other end) */
function itemAt(e: ReactPointerEvent, other: string): string | null {
  for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
    const id = el.closest<HTMLElement>('.react-flow__node[data-id]')?.dataset.id
    if (id && id !== other) return id
  }
  return null
}

/**
 * An arrow between the edges of two items: straight, attached wherever the line between their middles leaves them
 * (so it never takes a detour when items move), or gently curved. Double-click it to label it. When selected, a small
 * toolbar offers label, shape, reverse and delete, and a dot on each end can be dragged onto another item.
 */
export function ArrowEdge({ id, source, target, data, selected }: EdgeProps<BoardFlowEdge>) {
  const board = useBoard()
  const rf = useReactFlow()
  const from = useInternalNode(source)
  const to = useInternalNode(target)
  // An end being dragged to another item: where it is now
  const [moving, setMoving] = useState<{ end: End; point: Point } | null>(null)
  const highlighted = useRef<Element | null>(null)
  if (!from || !to) return null

  const a = box(from)
  const b = box(to)
  const curved = data?.shape === 'curved'
  const arrow = moving
    ? moving.end === 'target'
      ? straightArrow(a, { ...moving.point, width: 0, height: 0 })
      : straightArrow({ ...moving.point, width: 0, height: 0 }, b)
    : curved
      ? curvedArrow(a, b)
      : straightArrow(a, b)

  const label = data?.label ?? ''
  const editing = board.editingId === id
  const color = selected || moving ? 'var(--ring)' : 'var(--muted-foreground)'

  /** The item an end would attach to is lit up while the end is over it */
  const highlight = (el: Element | null) => {
    if (highlighted.current === el) return
    highlighted.current?.classList.remove('board-reconnect-target')
    el?.classList.add('board-reconnect-target')
    highlighted.current = el
  }

  const grip = (end: End, at: Point) => {
    const other = end === 'source' ? target : source
    const stop = () => {
      highlight(null)
      setMoving(null)
    }
    return (
      <div
        key={end}
        aria-hidden
        data-testid={`board-arrow-${end === 'source' ? 'start' : 'end'}`}
        className="board-arrow-grip nodrag nopan pointer-events-auto absolute size-3 cursor-grab rounded-full border-2 border-ring bg-background shadow-sm active:cursor-grabbing pointer-coarse:size-5"
        style={{ transform: `translate(-50%, -50%) translate(${at.x}px, ${at.y}px)`, zIndex: ON_TOP }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.stopPropagation()
          e.currentTarget.setPointerCapture(e.pointerId)
          setMoving({ end, point: at })
        }}
        onPointerMove={(e) => {
          if (moving?.end !== end) return
          setMoving({ end, point: rf.screenToFlowPosition({ x: e.clientX, y: e.clientY }) })
          const over = itemAt(e, other)
          highlight(over ? document.querySelector(`.react-flow__node[data-id="${CSS.escape(over)}"]`) : null)
        }}
        onPointerUp={(e) => {
          if (moving?.end !== end) return
          const over = itemAt(e, other)
          stop()
          if (over && over !== (end === 'source' ? source : target)) board.reconnectEdge(id, end, over)
        }}
        onPointerCancel={stop}
      />
    )
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={arrow.line}
        interactionWidth={18}
        style={{ stroke: color, strokeWidth: selected ? 2 : 1.5, ...(moving ? { strokeDasharray: '4 4' } : {}) }}
      />
      <path d={arrow.head} style={{ fill: color }} className="pointer-events-none" />
      <EdgeLabelRenderer>
        {selected && !editing && [grip('source', moving?.end === 'source' ? moving.point : arrow.start), grip('target', moving?.end === 'target' ? moving.point : arrow.end)]}
        {!moving && (
          <div
            className="nodrag nopan pointer-events-auto absolute flex flex-col items-center gap-1"
            style={{
              transform: `translate(-50%, -50%) translate(${arrow.label.x}px, ${arrow.label.y}px)`,
              ...(selected || editing ? { zIndex: ON_TOP } : {}),
            }}
          >
            {editing ? (
              <input
                autoFocus
                defaultValue={label}
                aria-label="Arrow label"
                placeholder="Label"
                className="h-7 w-36 rounded-md border bg-background px-2 text-center font-page text-xs shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/60 pointer-coarse:text-base"
                onBlur={(e) => board.setEdgeLabel(id, e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur()
                  else if (e.key === 'Escape') {
                    e.currentTarget.value = label
                    e.currentTarget.blur()
                  }
                }}
              />
            ) : (
              label && (
                <span
                  data-testid="board-arrow-label"
                  onDoubleClick={() => board.setEditingId(id)}
                  className={cn(
                    'board-arrow-label max-w-48 truncate rounded-md border bg-background px-2 py-0.5 font-page text-xs text-foreground shadow-sm',
                    selected && 'border-ring',
                  )}
                >
                  {label}
                </span>
              )
            )}
            {selected && !editing && (
              <BoardToolbar label="Arrow">
                <ToolbarButton label={label ? 'Edit label' : 'Add label'} icon={Tag} onClick={() => board.setEditingId(id)} />
                <ToolbarButton label="Curved" icon={Spline} pressed={curved} onClick={() => board.setEdgeShape(id, curved ? 'straight' : 'curved')} />
                <ToolbarButton label="Reverse direction" icon={ArrowLeftRight} onClick={() => board.reverseEdge(id)} />
                <ToolbarButton label="Delete arrow" icon={Trash2} onClick={() => board.removeEdges([id])} />
              </BoardToolbar>
            )}
          </div>
        )}
      </EdgeLabelRenderer>
    </>
  )
}
