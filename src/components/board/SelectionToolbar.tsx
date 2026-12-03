import { NodeToolbar, Position, useStore, type ReactFlowState } from '@xyflow/react'
import { AlignHorizontalSpaceAround, AlignStartVertical, CopyPlus, SquareDashed, Trash2 } from 'lucide-react'
import { RowDropdownMenu } from '@/components/ItemMenu'
import { Button } from '@/components/ui/button'
import { arrangeEntries, type MenuActions } from './board-menu-entries'
import { BoardToolbar, ToolbarButton, ToolbarDivider } from './BoardToolbar'

const selectedIds = (s: ReactFlowState) => s.nodes.filter((n) => n.selected).map((n) => n.id)
const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every((id, i) => id === b[i])

/**
 * The toolbar over several selected items: line them up or space them evenly, put a frame around them, duplicate or
 * remove them. (One selected item shows its own toolbar instead.)
 */
export function SelectionToolbar({
  hidden,
  actions,
  onFrame,
  onDuplicate,
  onRemove,
}: {
  /** While dragging: the toolbar would only be in the way */
  hidden: boolean
  actions: MenuActions
  onFrame: () => void
  onDuplicate: () => void
  onRemove: (ids: string[]) => void
}) {
  const ids = useStore(selectedIds, sameIds)
  const [align, distribute] = arrangeEntries(ids.length, actions)
  const menuButton = (label: string, Icon: typeof AlignStartVertical) => (
    <Button variant="ghost" size="xs" className="gap-1 px-1.5 pointer-coarse:h-9" aria-label={label}>
      <Icon />
      <span className="max-sm:sr-only">{label}</span>
    </Button>
  )
  return (
    <NodeToolbar nodeId={ids} isVisible={ids.length > 1 && !hidden} position={Position.Top} offset={14}>
      <BoardToolbar label={`${ids.length} items selected`}>
        <span className="px-1.5 text-xs text-muted-foreground tabular-nums">{ids.length} selected</span>
        <ToolbarDivider />
        {align.type === 'sub' && <RowDropdownMenu entries={align.entries} trigger={menuButton('Align', AlignStartVertical)} />}
        {distribute.type === 'sub' && <RowDropdownMenu entries={distribute.entries} trigger={menuButton('Distribute', AlignHorizontalSpaceAround)} />}
        <ToolbarDivider />
        <ToolbarButton label="Frame around them" icon={SquareDashed} onClick={onFrame} />
        <ToolbarButton label="Duplicate" icon={CopyPlus} shortcut="Ctrl D" onClick={onDuplicate} />
        <ToolbarButton label="Remove" icon={Trash2} shortcut="Delete" onClick={() => onRemove(ids)} />
      </BoardToolbar>
    </NodeToolbar>
  )
}
