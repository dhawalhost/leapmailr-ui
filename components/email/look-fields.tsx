'use client';

import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { SelectField, TextField } from '@/components/field';
import { Segmented } from '@/components/page';
import { Slider } from '@/components/email/inspector';
import { Label } from '@/components/ui/label';
import { type Brand, type BrandAssets, fonts } from '@/lib/email/design';

export const hexOf = (typed: string) => {
  const hex = typed.trim().replace(/^#?/, '#').toLowerCase();
  return /^#[0-9a-f]{6}$/.test(hex) ? hex : '';
};

/** A color to pick, type, or take from the saved ones. */
export function Color({ label, hideLabel, value, saved = [], onChange }: { label: string; hideLabel?: boolean; value: string; saved?: BrandAssets['colors']; onChange: (value: string) => void }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <div>
      <Label className={hideLabel ? 'sr-only' : 'mb-1.5 block'}>{label}</Label>
      <div className="flex h-10 items-center gap-1.5 rounded-lg border border-input bg-card pl-1.5 focus-within:ring-2 focus-within:ring-ring">
        <input type="color" aria-label={`Pick: ${label}`} value={value} onChange={(e) => onChange(e.target.value)} className="h-7 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0" />
        <input aria-label={label} value={typed ?? value} onBlur={() => setTyped(null)} onChange={(e) => { setTyped(e.target.value); const hex = hexOf(e.target.value); if (hex) onChange(hex); }}
          className="h-full w-full min-w-0 rounded-r-lg bg-transparent font-mono text-[13px] tracking-tight focus-visible:ring-0 focus-visible:ring-offset-0" />
        {saved.length > 0 && (
          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger aria-label={`Saved colors: ${label}`} title="Saved colors" className="mr-0.5 flex h-8 w-5 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"><ChevronDown className="h-4 w-4" aria-hidden /></DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={6} className="z-50 max-h-72 min-w-44 overflow-y-auto rounded-xl border bg-popover p-1.5">
                {saved.map((c, i) => (
                  <DropdownMenu.Item key={i} onSelect={() => onChange(c.value)} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[15px] outline-none data-[highlighted]:bg-muted">
                    <span aria-hidden className="h-5 w-5 rounded border" style={{ background: c.value }} />{c.name || c.value}
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>
    </div>
  );
}

/** Logo, colors and font of one email, with the saved ones on hand. */
export function LookFields({ look, assets, onChange }: { look: Brand; assets: Pick<BrandAssets, 'logos' | 'colors'>; onChange: (look: Brand) => void }) {
  const set = (patch: Partial<Brand>) => onChange({ ...look, ...patch });
  const [other, setOther] = useState(false);
  const saved = assets.logos.some((l) => l.url === look.logo);
  const custom = other || (Boolean(look.logo) && !saved);
  const pickColor = (label: string, key: 'accent' | 'text' | 'card' | 'background') => <Color label={label} value={look[key]} saved={assets.colors} onChange={(value) => set({ [key]: value })} />;
  return (
    <>
      <SelectField label="Logo" value={custom ? 'other' : look.logo} onChange={(e) => { setOther(e.target.value === 'other'); set({ logo: e.target.value === 'other' ? '' : e.target.value }); }}>
        <option value="">No logo, use the name</option>
        {assets.logos.filter((l) => l.url).map((l, i) => <option key={i} value={l.url}>{l.name || l.url}</option>)}
        <option value="other">Another picture</option>
      </SelectField>
      {custom && <TextField label="Web address of the logo" type="url" placeholder="https://" value={look.logo} onChange={(e) => { setOther(true); set({ logo: e.target.value.trim() }); }} />}
      {look.logo && <Slider label="Logo width" unit=" px" min={40} max={300} step={10} value={look.logoWidth} onChange={(e) => set({ logoWidth: Number(e.target.value) })} />}
      <TextField label="Name" hint="Shown when there is no logo, or it's blocked." maxLength={100} value={look.name} onChange={(e) => set({ name: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        {pickColor('Buttons and links', 'accent')}{pickColor('Text', 'text')}{pickColor('Behind the text', 'card')}{pickColor('Around the email', 'background')}
      </div>
      <SelectField label="Font" value={look.font} onChange={(e) => set({ font: e.target.value as Brand['font'] })}>
        {Object.entries(fonts).map(([key, f]) => <option key={key} value={key}>{f.name}</option>)}
      </SelectField>
      <div><p className="mb-1.5 text-sm font-medium">Corners</p><Segmented label="Corners" value={look.corners} options={[{ value: 'round', label: 'Round' }, { value: 'square', label: 'Square' }]} onChange={(corners) => set({ corners })} /></div>
    </>
  );
}
