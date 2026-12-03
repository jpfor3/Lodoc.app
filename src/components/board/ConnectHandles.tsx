import { Handle, Position, useConnection, useNodeId, useUpdateNodeInternals } from '@xyflow/react'
import { useLayoutEffect } from 'react'

const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left]

/**
 * Drawing arrows: a dot on each side (shown on hover or when the item is selected) to drag from, and, while
 * an arrow is being drawn, the whole item as the place to drop it. Arrows attach to the nearest edge on
 * their own (ArrowEdge), so which dot or where on the item doesn't matter.
 */
export function ConnectHandles() {
  const connecting = useConnection((c) => c.inProgress)
  // Items hide their dots while edited: when they come back, React Flow must measure them again, or arrows to an
  // item that kept its size (a sticky note, a card) would have nothing to attach to and not be drawn
  const nodeId = useNodeId()
  const updateNodeInternals = useUpdateNodeInternals()
  useLayoutEffect(() => {
    if (nodeId) updateNodeInternals(nodeId)
  }, [nodeId, updateNodeInternals])
  return (
    <>
      {SIDES.map((side) => (
        <Handle key={side} id={side} type="source" position={side} isConnectableEnd={false} className="board-connect" />
      ))}
      <Handle
        id="drop"
        type="target"
        position={Position.Top}
        isConnectableStart={false}
        className="board-drop"
        style={{ pointerEvents: connecting ? 'all' : 'none' }}
      />
    </>
  )
}
