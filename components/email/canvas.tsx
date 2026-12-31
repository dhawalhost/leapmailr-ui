'use client';

import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus } from 'lucide-react';
import { AddMenu, blockName } from '@/components/email/blocks';
import { RichText } from '@/components/email/rich-text';
import { type Block, type BlockOf, type BlockType, type Brand, fonts, insertAfter, newBlock, updateBlock } from '@/lib/email/design';
import { blockHTML, linkColor, lookOf, mix, readableOn } from '@/lib/email/render';

type Look = ReturnType<typeof lookOf>;
export interface Selection { id: string; at?: { x: number; y: number } | null }

interface Shared {
  selected: Selection | null;
  names: string[];
  onSelect: (selection: Selection | null) => void;
  onChange: (blocks: Block[]) => void;
  blocks: Block[];
}

function Content({ block, look, chosen, shared }: { block: Block; look: Look; chosen: boolean; shared: Shared }) {
  const set = (next: Block) => shared.onChange(updateBlock(shared.blocks, next));
  if (block.type === 'columns') return <Columns block={block} look={look} shared={shared} />;
  if (block.type === 'html') return <iframe title="Your HTML" sandbox="" srcDoc={block.code} className="pointer-events-none block h-40 w-full bg-white" />;
  if (chosen && (block.type === 'text' || block.type === 'heading')) {
    const heading = block.type === 'heading';
    const edit = (
      <RichText key={block.id} label={blockName(block.type)} heading={heading} doc={block.doc} align={block.align} at={shared.selected?.at} names={shared.names}
        onAlign={(align) => set({ ...block, align })} onChange={(doc) => set({ ...block, doc })} />
    );
    return <div className={heading ? 'email-heading' : ''} style={{ textAlign: block.align, ...(heading ? { fontSize: block.size === 'large' ? 26 : 19, lineHeight: 1.25, fontWeight: 'bold' } : {}) }}>{edit}</div>;
  }
  if (chosen && block.type === 'footer') {
    return (
      <div style={{ fontSize: 13, lineHeight: 1.5 }}>
        <RichText key={block.id} label="Footer" doc={block.doc} at={shared.selected?.at} names={shared.names} onChange={(doc) => set({ ...block, doc })} />
        {block.unsubscribe && <p style={{ margin: '8px 0 0' }}><u>Unsubscribe</u></p>}
      </div>
    );
  }
  // blockHTML escapes everything people type. Their own HTML is in a frame above.
  return <div dangerouslySetInnerHTML={{ __html: blockHTML(block, look) }} />;
}

function Columns({ block, look, shared }: { block: BlockOf<'columns'>; look: Look; shared: Shared }) {
  const width = Math.floor((look.width - 24 * (block.cells.length - 1)) / block.cells.length);
  return (
    <div className="flex flex-wrap gap-6 sm:flex-nowrap">
      {block.cells.map((cell, i) => (
        <div key={i} className="email-cell min-w-0 basis-full space-y-3">
          {cell.map((b) => <Frame key={b.id} block={b} look={{ ...look, width }} shared={shared} />)}
          {cell.length === 0 && (
            <AddMenu nested onPick={(type) => {
              const added = newBlock(type);
              shared.onChange(updateBlock(shared.blocks, { ...block, cells: block.cells.with(i, [added]) }));
              shared.onSelect({ id: added.id });
            }}>
              <button type="button" data-placeholder className="flex w-full items-center justify-center gap-1.5"><Plus className="h-4 w-4" aria-hidden />Add to this column</button>
            </AddMenu>
          )}
        </div>
      ))}
    </div>
  );
}

/** A block with its outline. Clicking it selects it. */
function Frame({ block, look, shared, children }: { block: Block; look: Look; shared: Shared; children?: React.ReactNode }) {
  const chosen = shared.selected?.id === block.id;
  return (
    <div
      data-block={block.type}
      data-id={block.id}
      className={`group/block relative rounded-sm outline outline-2 outline-offset-[6px] transition-[outline-color] ${chosen ? 'z-10 outline-primary' : 'outline-transparent hover:outline-primary/35 has-[[data-block]:hover]:outline-transparent'}`}
      onClick={(e) => {
        e.stopPropagation();
        if ((e.target as HTMLElement).closest('a')) e.preventDefault();
        if (!chosen && !(e.target as HTMLElement).closest('[data-tool]')) shared.onSelect({ id: block.id, at: { x: e.clientX, y: e.clientY } });
      }}
    >
      {!chosen && (
        <button type="button" data-tool onClick={() => shared.onSelect({ id: block.id, at: { x: 0, y: 0 } })}
          className="sr-only z-20 rounded-md bg-primary px-2 py-1 font-sans text-sm text-primary-foreground focus:not-sr-only focus:absolute focus:-top-4 focus:right-0">
          Edit {blockName(block.type).toLowerCase()}
        </button>
      )}
      {children}
      <Content block={block} look={look} chosen={chosen} shared={shared} />
    </div>
  );
}

function SortableFrame({ block, look, shared }: { block: Block; look: Look; shared: Shared }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const chosen = shared.selected?.id === block.id;
  const add = (type: BlockType) => {
    const added = newBlock(type);
    shared.onChange(insertAfter(shared.blocks, block.id, added));
    shared.onSelect({ id: added.id, at: null });
  };
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={isDragging ? 'relative z-20 opacity-70' : ''}>
      <Frame block={block} look={look} shared={shared}>
        <button type="button" data-tool {...attributes} {...listeners} aria-label={`Move ${blockName(block.type).toLowerCase()}`} title="Drag to move"
          className={`absolute -left-[30px] top-0 flex h-7 w-5 touch-none cursor-grab items-center justify-center rounded text-current transition-opacity focus-visible:opacity-100 group-hover/block:opacity-70 ${chosen ? 'opacity-70' : 'opacity-0'}`}>
          <GripVertical className="h-4 w-4" aria-hidden />
        </button>
        <AddMenu onPick={add}>
          <button type="button" data-tool aria-label={`Add a block below this ${blockName(block.type).toLowerCase()}`} title="Add a block here"
            className={`absolute -bottom-[25px] left-1/2 z-20 flex h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity focus-visible:opacity-100 group-hover/block:opacity-100 data-[state=open]:opacity-100 ${chosen ? 'opacity-100' : 'opacity-0'}`}>
            <Plus className="h-4 w-4" aria-hidden />
          </button>
        </AddMenu>
      </Frame>
    </li>
  );
}

/** The email itself, where blocks are picked, typed in and dragged. */
export function Canvas({ brand, ...shared }: Shared & { brand: Brand }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const { blocks } = shared;
  const look = lookOf(brand, true);
  const body = blocks.filter((b) => b.type !== 'footer');
  const footers = blocks.filter((b) => b.type === 'footer');
  const outside = mix(readableOn(brand.background), brand.background, 0.62);

  const drop = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const at = (id: unknown) => body.findIndex((b) => b.id === id);
    shared.onChange([...arrayMove(body, at(active.id), at(over.id)), ...footers]);
  };

  return (
    <div className="email-canvas rounded-xl border px-3 pb-8 pt-14 sm:px-4" onClick={() => shared.onSelect(null)}
      style={{ background: brand.background, fontFamily: fonts[brand.font].stack, fontSize: 16, lineHeight: 1.55, color: brand.text, ['--email-link' as string]: linkColor(brand) }}>
      <div className="mx-auto max-w-[600px] px-8 py-8" style={{ background: brand.card, borderRadius: brand.corners === 'round' ? 12 : 0 }}>
        <DndContext id="email" sensors={sensors} collisionDetection={closestCenter} onDragEnd={drop}>
          <SortableContext items={body} strategy={verticalListSortingStrategy}>
            <ul className="space-y-5" style={{ listStyle: 'none' }}>{body.map((b) => <SortableFrame key={b.id} block={b} look={look} shared={shared} />)}</ul>
          </SortableContext>
        </DndContext>
        {body.length === 0 && <p data-placeholder>Add a block to start</p>}
      </div>
      {footers.length > 0 && (
        <div className="mx-auto max-w-[600px] space-y-3 px-8 pt-5" style={{ color: outside }}>
          {footers.map((b) => <Frame key={b.id} block={b} look={{ ...look, brand: { ...brand, card: brand.background, text: outside } }} shared={shared} />)}
        </div>
      )}
    </div>
  );
}
