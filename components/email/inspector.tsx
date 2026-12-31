'use client';

import { useId } from 'react';
import { ArrowDown, ArrowUp, Copy, type LucideIcon, Plus, Trash2, X } from 'lucide-react';
import { AreaField, CheckField, TextField } from '@/components/field';
import { Segmented } from '@/components/page';
import { blockName, blockTypes } from '@/components/email/blocks';
import { LineField } from '@/components/email/rich-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Align, Block, BlockType } from '@/lib/email/design';
import { safeLink } from '@/lib/email/render';

const aligns: { value: Align; label: string }[] = [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }];
const Position = ({ value, onChange }: { value: Align; onChange: (align: Align) => void }) => (
  <div><p className="mb-1.5 text-sm font-medium">Position</p><Segmented label="Position" value={value} options={aligns} onChange={onChange} /></div>
);

export function Slider({ label, value, unit, ...range }: { label: string; value: number; unit: string; min: number; max: number; step?: number; onChange: React.ChangeEventHandler<HTMLInputElement> }) {
  const id = useId();
  return (
    <div>
      <div className="mb-1.5 flex justify-between"><Label htmlFor={id}>{label}</Label><span className="text-sm tabular-nums text-muted-foreground">{value}{unit}</span></div>
      <input id={id} type="range" value={value} {...range} className="w-full accent-primary" />
    </div>
  );
}

const Act = ({ icon: Icon, label, disabled, run }: { icon: LucideIcon; label: string; disabled?: boolean; run: () => void }) => (
  <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={label} title={label} disabled={disabled} onClick={run}><Icon /></Button>
);

/** Rows of two fields that can be added and removed. */
function Pairs<T>({ rows, blank, add, onChange, children }: { rows: T[]; blank: T; add: string; onChange: (rows: T[]) => void; children: (row: T, set: (patch: Partial<T>) => void, index: number) => React.ReactNode }) {
  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div key={i} className="flex items-start gap-1">
          <div className="min-w-0 flex-1 space-y-1.5">{children(row, (patch) => onChange(rows.with(i, { ...row, ...patch })), i)}</div>
          {rows.length > 1 && <Act icon={X} label="Remove this row" run={() => onChange(rows.toSpliced(i, 1))} />}
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...rows, blank])}><Plus aria-hidden />{add}</Button>
    </div>
  );
}

function Settings({ block, names, onChange, onLook }: { block: Block; names: string[]; onChange: (block: Block) => void; onLook: () => void }) {
  switch (block.type) {
    case 'heading': return (
      <div><p className="mb-1.5 text-sm font-medium">Size</p><Segmented label="Size" value={block.size} options={[{ value: 'large', label: 'Large' }, { value: 'small', label: 'Small' }]} onChange={(size) => onChange({ ...block, size })} /></div>
    );
    case 'text': return <p className="max-lg:hidden text-[15px] text-muted-foreground">Type on the email. Use Detail in the bar above the text for anything that changes per person, such as their name. Click a detail to say what to write when it&apos;s empty.</p>;
    case 'button': return (
      <>
        <LineField label="Words" value={block.label} names={names} onChange={(label) => onChange({ ...block, label })} />
        <LineField label="Opens" value={block.href} names={names} placeholder="https://" onChange={(href) => onChange({ ...block, href })} hint={block.href && !safeLink(block.href) ? 'Finish this address, or the button does nothing.' : undefined} />
        {!block.wide && <Position value={block.align} onChange={(align) => onChange({ ...block, align })} />}
        <CheckField label="Full width" checked={block.wide} onChange={(e) => onChange({ ...block, wide: e.target.checked })} />
      </>
    );
    case 'image': return (
      <>
        <LineField label="Web address of the picture" value={block.src} names={names} placeholder="https://" onChange={(src) => onChange({ ...block, src })} />
        <TextField label="Description" value={block.alt} onChange={(e) => onChange({ ...block, alt: e.target.value })} hint="Read aloud, and shown when the picture is blocked." />
        <LineField label="Opens (optional)" value={block.href} names={names} placeholder="https://" onChange={(href) => onChange({ ...block, href })} />
        <Slider label="Width" unit="%" min={10} max={100} step={5} value={block.width} onChange={(e) => onChange({ ...block, width: Number(e.target.value) })} />
        {block.width < 100 && <Position value={block.align} onChange={(align) => onChange({ ...block, align })} />}
      </>
    );
    case 'logo': return (
      <>
        <Position value={block.align} onChange={(align) => onChange({ ...block, align })} />
        <Button type="button" variant="outline" size="sm" onClick={onLook}>Change the logo</Button>
      </>
    );
    case 'columns': return (
      <>
        <div>
          <p className="mb-1.5 text-sm font-medium">Columns</p>
          <Segmented label="Columns" value={block.cells.length} options={[{ value: 2, label: '2' }, { value: 3, label: '3' }]}
            onChange={(n) => onChange({ ...block, cells: n > block.cells.length ? [...block.cells, []] : [block.cells[0], block.cells.slice(1).flat()] })} />
        </div>
        <p className="text-[15px] text-muted-foreground">Click anything inside a column to change it. On phones the columns go under each other.</p>
      </>
    );
    case 'details': return (
      <Pairs rows={block.rows} blank={{ label: '', value: '' }} add="Add a row" onChange={(rows) => onChange({ ...block, rows })}>
        {(row, set) => (
          <>
            <LineField hideLabel label="Label" placeholder="Label" value={row.label} names={names} onChange={(label) => set({ label })} />
            <LineField hideLabel label="Value" placeholder="Value" value={row.value} names={names} onChange={(value) => set({ value })} />
          </>
        )}
      </Pairs>
    );
    case 'list': {
      const code = (s: string) => s.replace(/[\s-]+/g, '_').replace(/\W/g, '');
      return (
        <>
          <p className="text-[15px] text-muted-foreground">Repeats a row for each thing in a list, such as the items of an order.</p>
          <TextField label="Name of the list in your code" value={block.name} onChange={(e) => onChange({ ...block, name: code(e.target.value) })} inputClassName="font-mono text-sm" />
          <div>
            <p className="mb-1.5 text-sm font-medium">Columns</p>
            <Pairs rows={block.fields} blank={{ key: '', label: '' }} add="Add a column" onChange={(fields) => onChange({ ...block, fields })}>
              {(f, set) => (
                <div className="grid grid-cols-2 gap-1.5">
                  <Input aria-label="Title of the column" placeholder="Title" value={f.label} onChange={(e) => set({ label: e.target.value })} />
                  <Input aria-label="Name in your code" placeholder="name" value={f.key} onChange={(e) => set({ key: code(e.target.value) })} className="font-mono text-sm" />
                </div>
              )}
            </Pairs>
          </div>
        </>
      );
    }
    case 'divider': return <p className="text-[15px] text-muted-foreground">A thin line between two parts.</p>;
    case 'spacer': return <Slider label="Height" unit=" px" min={4} max={96} step={4} value={block.height} onChange={(e) => onChange({ ...block, height: Number(e.target.value) })} />;
    case 'html': return <AreaField label="HTML" spellCheck={false} value={block.code} onChange={(e) => onChange({ ...block, code: e.target.value })} inputClassName="h-56 font-mono text-sm" hint="Goes into the email exactly like this." />;
    case 'footer': return <CheckField label="Unsubscribe link" hint="For newsletters and offers. It appears when the email is sent with unsubscribe turned on." checked={block.unsubscribe} onChange={(e) => onChange({ ...block, unsubscribe: e.target.checked })} />;
  }
}

/** Settings of the selected block. */
export function Inspector({ block, parent, names, first, last, onChange, onMove, onDuplicate, onRemove, onParent, onLook, onClose }: {
  block: Block;
  parent?: Block;
  names: string[];
  first: boolean;
  last: boolean;
  onChange: (block: Block) => void;
  onMove: (by: -1 | 1) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onParent: () => void;
  onLook: () => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="flex items-center gap-0.5 border-b py-2 pl-4 pr-2">
        <h2 className="mr-auto font-semibold">{blockName(block.type)}</h2>
        <Act icon={ArrowUp} label="Move up" disabled={first} run={() => onMove(-1)} />
        <Act icon={ArrowDown} label="Move down" disabled={last} run={() => onMove(1)} />
        <Act icon={Copy} label="Duplicate" run={onDuplicate} />
        <Act icon={Trash2} label="Delete" run={onRemove} />
        <Act icon={X} label="Done" run={onClose} />
      </div>
      <div key={block.id} className={`space-y-4 p-4 ${block.type === 'text' && !parent ? 'max-lg:hidden' : ''}`}>
        <Settings block={block} names={names} onChange={onChange} onLook={onLook} />
        {parent && <Button type="button" variant="outline" size="sm" onClick={onParent}>Change the columns</Button>}
      </div>
    </>
  );
}

export const AddGrid = ({ onPick }: { onPick: (type: BlockType) => void }) => (
  <div className="grid grid-cols-3 gap-2">
    {blockTypes.map(({ type, name, icon: Icon }) => (
      <button key={type} type="button" onClick={() => onPick(type)} className="flex h-[4.5rem] flex-col items-center justify-center gap-1.5 rounded-lg border bg-card px-1 text-center text-sm leading-tight transition-colors hover:border-primary">
        <Icon className="h-[18px] w-[18px] text-muted-foreground" strokeWidth={1.75} aria-hidden />{name}
      </button>
    ))}
  </div>
);
