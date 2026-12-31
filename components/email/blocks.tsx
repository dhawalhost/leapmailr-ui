'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { AlignLeft, Code, Columns2, Heading, Image as ImageIcon, List, type LucideIcon, Minus, MousePointerClick, PanelBottom, Rows3, Space, Stamp } from 'lucide-react';
import type { BlockType } from '@/lib/email/design';

export const blockTypes: { type: BlockType; name: string; icon: LucideIcon }[] = [
  { type: 'heading', name: 'Heading', icon: Heading },
  { type: 'text', name: 'Text', icon: AlignLeft },
  { type: 'button', name: 'Button', icon: MousePointerClick },
  { type: 'image', name: 'Picture', icon: ImageIcon },
  { type: 'columns', name: 'Columns', icon: Columns2 },
  { type: 'details', name: 'Details', icon: Rows3 },
  { type: 'list', name: 'Repeating list', icon: List },
  { type: 'divider', name: 'Line', icon: Minus },
  { type: 'spacer', name: 'Space', icon: Space },
  { type: 'logo', name: 'Logo', icon: Stamp },
  { type: 'html', name: 'HTML', icon: Code },
  { type: 'footer', name: 'Footer', icon: PanelBottom },
];
export const blockName = (type: BlockType) => blockTypes.find((b) => b.type === type)!.name;

/** What fits inside a column. */
const inColumn = (type: BlockType) => type !== 'columns' && type !== 'footer';

export function AddMenu({ nested = false, onPick, children }: { nested?: boolean; onPick: (type: BlockType) => void; children: React.ReactNode }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content sideOffset={6} className="z-50 grid w-72 grid-cols-2 rounded-xl border bg-popover p-1.5" onCloseAutoFocus={(e) => e.preventDefault()}>
          {blockTypes.filter((b) => !nested || inColumn(b.type)).map(({ type, name, icon: Icon }) => (
            <DropdownMenu.Item key={type} onSelect={() => onPick(type)} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-[15px] outline-none data-[highlighted]:bg-muted">
              <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />{name}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
