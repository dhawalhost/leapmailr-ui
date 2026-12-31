'use client';

import { useMemo, useState } from 'react';
import { SelectField, TextField } from '@/components/field';
import { Segmented } from '@/components/page';
import { Slider } from '@/components/email/inspector';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAction } from '@/hooks/use-action';
import { projectAPI, templateAPI } from '@/lib/api';
import { type Brand, brandOf, fonts, readDesign } from '@/lib/email/design';
import { render } from '@/lib/email/render';
import { starters } from '@/lib/email/starters';
import { useProjectStore } from '@/lib/store';
import { fillVariables, type Template } from '@/lib/template-variables';
import type { Project } from '@/types/project';

/** Saves the look, and writes every visual template of the project again with it. */
async function saveBrand(project: Project, brand: Brand) {
  await projectAPI.update(project.id, { brand });
  const { setProjects } = useProjectStore.getState();
  setProjects((await projectAPI.list()).data);
  const templates: Template[] = (await templateAPI.list({ project_id: project.id, limit: 500 })).data.data ?? [];
  let changed = 0;
  for (const t of templates) {
    const design = readDesign(t.design);
    if (!design) continue;
    const { html, text } = render(design, brand, t.subject);
    if (html === t.html_content && text === t.text_content) continue;
    await templateAPI.update(t.id, { design, html_content: html, text_content: text });
    changed += 1;
  }
  return changed;
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [typed, setTyped] = useState(value);
  const change = (next: string) => {
    setTyped(next);
    const hex = next.trim().replace(/^#?/, '#').toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(hex)) onChange(hex);
  };
  return (
    <div>
      <Label className="mb-1.5 block">{label}</Label>
      <div className="flex h-10 items-center gap-2 rounded-lg border border-input bg-card pl-1.5 focus-within:ring-2 focus-within:ring-ring">
        <input type="color" aria-label={`Pick the ${label.toLowerCase()}`} value={value} onChange={(e) => change(e.target.value)} className="h-7 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0" />
        <input aria-label={label} value={typed} onChange={(e) => change(e.target.value)} onBlur={() => setTyped(value)} className="h-full w-full min-w-0 rounded-r-lg bg-transparent font-mono text-sm focus-visible:ring-0 focus-visible:ring-offset-0" />
      </div>
    </div>
  );
}

/** Logo, colors and font of every email from a project. */
export function BrandForm({ project, onSaved }: { project: Project; onSaved?: () => void }) {
  const act = useAction();
  const [brand, setBrand] = useState(() => brandOf(project.brand));
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<Brand>) => setBrand({ ...brand, ...patch });
  const example = useMemo(() => {
    const s = starters.find((x) => x.name === 'Order confirmation')!;
    return fillVariables(render(s.design, brand, s.subject).html, s.sample);
  }, [brand]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation(); // this form can be opened from inside another one
    setSaving(true);
    let changed = 0;
    const ok = await act(async () => { changed = await saveBrand(project, brand); }, 'The look was not saved everywhere');
    if (ok) await act(async () => undefined, '', changed === 0 ? 'Look saved' : `Look saved, and ${changed} ${changed === 1 ? 'template' : 'templates'} updated`);
    setSaving(false);
    if (ok) onSaved?.();
  };

  return (
    <form onSubmit={save} className="grid gap-8 md:grid-cols-[19rem_1fr]">
      <div className="space-y-4">
        <TextField label="Name" placeholder={project.name} hint="Shown when there is no logo, or it's blocked." maxLength={100} value={brand.name} onChange={(e) => set({ name: e.target.value })} />
        <TextField label="Web address of your logo" type="url" placeholder="https://" value={brand.logo} onChange={(e) => set({ logo: e.target.value.trim() })} hint="A PNG or JPG. Many mail apps don't show SVG." />
        {brand.logo && <Slider label="Logo width" unit=" px" min={40} max={300} step={10} value={brand.logoWidth} onChange={(e) => set({ logoWidth: Number(e.target.value) })} />}
        <div className="grid grid-cols-2 gap-3">
          <Color label="Buttons and links" value={brand.accent} onChange={(accent) => set({ accent })} />
          <Color label="Text" value={brand.text} onChange={(text) => set({ text })} />
          <Color label="Behind the text" value={brand.card} onChange={(card) => set({ card })} />
          <Color label="Around the email" value={brand.background} onChange={(background) => set({ background })} />
        </div>
        <SelectField label="Font" hint="Only fonts that every mail app has." value={brand.font} onChange={(e) => set({ font: e.target.value as Brand['font'] })}>
          {Object.entries(fonts).map(([key, f]) => <option key={key} value={key}>{f.name}</option>)}
        </SelectField>
        <div><p className="mb-1.5 text-sm font-medium">Corners</p><Segmented label="Corners" value={brand.corners} options={[{ value: 'round', label: 'Round' }, { value: 'square', label: 'Square' }]} onChange={(corners) => set({ corners })} /></div>
        <Button type="submit" disabled={saving}>{saving ? 'Saving' : 'Save the look'}</Button>
      </div>
      <iframe title="Example email with this look" sandbox="" srcDoc={example} className="h-[44rem] w-full rounded-xl border bg-white max-md:h-[32rem]" />
    </form>
  );
}
