'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function RowMenu({ label, items }: { label: string; items: { name: string; run: () => void; danger?: boolean }[] }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild><Button variant="ghost" size="icon" className="h-8 w-8" aria-label={label}><MoreHorizontal /></Button></DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={4} className="z-40 min-w-44 rounded-xl border bg-popover p-1.5">
          {items.map((item) => (
            <DropdownMenu.Item key={item.name} onSelect={item.run} className={`cursor-pointer rounded-md px-2.5 py-1.5 text-[15px] outline-none data-[highlighted]:bg-muted ${item.danger ? 'text-destructive' : ''}`}>
              {item.name}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
