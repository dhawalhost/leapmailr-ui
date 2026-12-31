'use client';

import { useEffect, useState } from 'react';
import { TextField } from '@/components/field';
import { Canvas, type Selection } from '@/components/email/canvas';
import { AddGrid, Inspector } from '@/components/email/inspector';
import { Button } from '@/components/ui/button';
import { type Block, type BlockType, type Brand, type Design, duplicateBlock, findBlock, insertAfter, moveBlock, newBlock, removeBlock, updateBlock } from '@/lib/email/design';

/** Footers stay below the rest. */
const inOrder = (blocks: Block[]) => [...blocks.filter((b) => b.type !== 'footer'), ...blocks.filter((b) => b.type === 'footer')];

export function VisualEditor({ design, brand, names, onChange, onLook }: { design: Design; brand: Brand; names: string[]; onChange: (design: Design) => void; onLook: () => void }) {
  const [selected, setSelected] = useState<Selection | null>(null);
  const { blocks } = design;
  const change = (next: Block[]) => onChange({ ...design, blocks: inOrder(next) });
  const block = selected ? findBlock(blocks, selected.id) : undefined;
  const parent = block && blocks.find((b) => b.type === 'columns' && b.cells.some((c) => c.includes(block)));
  // The list that moving up and down happens in.
  const list = !block ? [] : parent?.type === 'columns' ? parent.cells.find((c) => c.includes(block))! : blocks.filter((b) => (b.type === 'footer') === (block.type === 'footer'));

  // On a phone the settings cover the lower half, so the block moves above them.
  const id = selected?.id;
  useEffect(() => {
    const el = id && window.innerWidth < 1024 && document.querySelector(`[data-id="${id}"]`);
    if (!el) return;
    const { top, bottom } = el.getBoundingClientRect();
    if (top < 180 || bottom > window.innerHeight * 0.5) window.scrollBy({ top: top - 180, behavior: 'smooth' });
  }, [id]);

  const add = (type: BlockType) => {
    const added = newBlock(type);
    change(block && !parent ? insertAfter(blocks, block.id, added) : [...blocks, added]);
    setSelected({ id: added.id });
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Canvas brand={brand} blocks={blocks} selected={selected} names={names} onSelect={setSelected} onChange={change} />
      <div className={block ? 'max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 lg:sticky lg:top-24' : 'lg:sticky lg:top-24'}>
        <div className={`overflow-y-auto rounded-xl border bg-card lg:max-h-[calc(100dvh-7rem)] ${block ? 'max-lg:max-h-[45dvh] max-lg:rounded-b-none' : ''}`}>
          {block ? (
            <Inspector
              block={block} parent={parent} names={names} first={list[0] === block} last={list.at(-1) === block}
              onChange={(next) => change(updateBlock(blocks, next))}
              onMove={(by) => change(moveBlock(blocks, block.id, by))}
              onDuplicate={() => { const [next, id] = duplicateBlock(blocks, block.id); change(next); setSelected({ id }); }}
              onRemove={() => { change(removeBlock(blocks, block.id)); setSelected(null); }}
              onParent={() => setSelected({ id: parent!.id })}
              onLook={onLook} onClose={() => setSelected(null)}
            />
          ) : (
            <div className="space-y-6 p-4">
              <section><h2 className="mb-3 font-semibold">Add a block</h2><AddGrid onPick={add} /></section>
              <TextField label="Preview text" value={design.preheader} maxLength={200} onChange={(e) => onChange({ ...design, preheader: e.target.value })} hint="Shown after the subject in the list of emails." />
              <div>
                <Button type="button" variant="outline" size="sm" onClick={onLook}>Logo, colors and font</Button>
                <p className="mt-1.5 text-sm text-muted-foreground">Shared by every template in this project.</p>
              </div>
            </div>
          )}
        </div>
      </div>
      {block && <div aria-hidden className="h-[40dvh] lg:hidden" />}
    </div>
  );
}
