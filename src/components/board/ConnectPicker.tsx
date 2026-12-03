import { useState } from 'react'
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import type { Note } from '@/db/schema'
import { itemLabel, type BoardFlowNode } from './flow'
import { ITEM_ICONS } from './item-icons'

/**
 * Picks an item on the board from a list: the keyboard way to draw an arrow ("Connect to…") or to attach an arrow's
 * end to another item ("Change end…").
 */
export function ConnectPicker({
  open,
  title,
  description,
  exclude,
  nodes,
  notes,
  onClose,
  onPick,
}: {
  open: boolean
  title: string
  description: string
  /** Items not to offer (the item the arrow starts at) */
  exclude: string[]
  nodes: BoardFlowNode[]
  notes: Map<string, Note>
  onClose: () => void
  onPick: (targetId: string) => void
}) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const items = nodes
    .filter((n) => !exclude.includes(n.id))
    .map((n) => ({ id: n.id, type: n.data.type, label: itemLabel(n.data, notes) }))
    .filter((i) => !q || i.label.toLowerCase().includes(q))

  const close = () => {
    setQuery('')
    onClose()
  }

  return (
    <CommandDialog open={open} onOpenChange={(isOpen) => !isOpen && close()} title={title} description={description}>
      <Command shouldFilter={false} label="Search items on this board">
        <CommandInput placeholder="Search items on this board…" value={query} onValueChange={setQuery} />
        <CommandList>
          <CommandEmpty>Nothing else on this board matches.</CommandEmpty>
          <CommandGroup>
            {items.map((item) => {
              const Icon = ITEM_ICONS[item.type]
              return (
                <CommandItem
                  key={item.id}
                  value={item.id}
                  className="min-h-9"
                  onSelect={() => {
                    close()
                    onPick(item.id)
                  }}
                >
                  <Icon className="text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                </CommandItem>
              )
            })}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
