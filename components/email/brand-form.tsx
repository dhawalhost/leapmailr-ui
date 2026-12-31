'use client';

import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Color, LookFields } from '@/components/email/look-fields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAction } from '@/hooks/use-action';
import { projectAPI } from '@/lib/api';
import { assetsOf, type Brand, type BrandAssets } from '@/lib/email/design';
import { render } from '@/lib/email/render';
import { starters } from '@/lib/email/starters';
import { useProjectStore } from '@/lib/store';
import { fillVariables } from '@/lib/template-variables';
import type { Project } from '@/types/project';

/** Saves the brand assets. An empty object means they were offered and skipped. */
export async function saveAssets(project: Project, assets: BrandAssets | Record<string, never>) {
  await projectAPI.update(project.id, { brand: assets });
  useProjectStore.getState().setProjects((await projectAPI.list()).data);
}

const Remove = ({ label, run }: { label: string; run: () => void }) => <Button type="button" variant="ghost" size="icon" className="w-8 shrink-0" aria-label={label} onClick={run}><X /></Button>;

/** Saved logos and colors of a project, and the look its new templates start with. */
export function BrandForm({ project, onSaved, children }: { project: Project; onSaved?: (look: Brand) => void; children?: React.ReactNode }) {
  const act = useAction();
  const [assets, setAssets] = useState(() => {
    const a = assetsOf(project.brand);
    return { ...a, look: { ...a.look, name: a.look.name || (project.is_default ? '' : project.name) } };
  });
  const [saving, setSaving] = useState(false);
  const { logos, colors, look } = assets;
  const example = useMemo(() => {
    const s = starters.find((x) => x.name === 'Order confirmation')!;
    return fillVariables(render(s.design, look, s.subject).html, s.sample);
  }, [look]);

  const setLogo = (i: number, patch: Partial<BrandAssets['logos'][number]>) => {
    const next = { ...logos[i], ...patch };
    // The first logo is used right away, and stays chosen while its address is typed.
    const follow = look.logo === logos[i].url;
    setAssets({ ...assets, logos: logos.with(i, next), look: follow ? { ...look, logo: next.url } : look });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation(); // this form can be opened from inside another one
    setSaving(true);
    const clean = assetsOf(assets);
    const ok = await act(() => saveAssets(project, clean), 'The brand assets were not saved', 'Brand assets saved');
    setSaving(false);
    if (ok) onSaved?.(clean.look);
  };

  return (
    <form onSubmit={save} className="grid gap-8 md:grid-cols-[21rem_minmax(0,1fr)]">
      <div className="space-y-8">
        <fieldset>
          <legend className="mb-1 font-semibold">Logos</legend>
          <p className="mb-3 text-sm text-muted-foreground">The web address of a PNG or JPG. Many mail apps don&apos;t show SVG.</p>
          <div className="space-y-2">
            {logos.map((l, i) => (
              <div key={i} className="flex gap-1.5">
                <Input aria-label={`Name of logo ${i + 1}`} placeholder="Name" maxLength={60} className="w-24 shrink-0 px-2.5" value={l.name} onChange={(e) => setLogo(i, { name: e.target.value })} />
                <Input type="url" required aria-label={`Web address of logo ${i + 1}`} placeholder="https://" className="min-w-0 flex-1 px-2.5" value={l.url} onChange={(e) => setLogo(i, { url: e.target.value.trim() })} />
                <Remove label={`Remove logo ${i + 1}`} run={() => setAssets({ ...assets, logos: logos.toSpliced(i, 1), look: look.logo === l.url ? { ...look, logo: '' } : look })} />
              </div>
            ))}
            {logos.length < 10 && <Button type="button" variant="outline" size="sm" onClick={() => setAssets({ ...assets, logos: [...logos, { name: '', url: '' }] })}><Plus aria-hidden />Add a logo</Button>}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1 font-semibold">Colors</legend>
          <p className="mb-3 text-sm text-muted-foreground">Offered wherever you pick a color in the editor.</p>
          <div className="space-y-2">
            {colors.map((c, i) => {
              const set = (patch: Partial<typeof c>) => setAssets({ ...assets, colors: colors.with(i, { ...c, ...patch }) });
              return (
                <div key={i} className="flex gap-1.5">
                  <Input aria-label={`Name of color ${i + 1}`} placeholder="Name" maxLength={60} className="min-w-0 flex-1 px-2.5" value={c.name} onChange={(e) => set({ name: e.target.value })} />
                  <div className="w-36"><Color hideLabel label={`Color ${i + 1}`} value={c.value} onChange={(value) => set({ value })} /></div>
                  <Remove label={`Remove color ${i + 1}`} run={() => setAssets({ ...assets, colors: colors.toSpliced(i, 1) })} />
                </div>
              );
            })}
            {colors.length < 20 && <Button type="button" variant="outline" size="sm" onClick={() => setAssets({ ...assets, colors: [...colors, { name: '', value: '#0a6b45' }] })}><Plus aria-hidden />Add a color</Button>}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-3 font-semibold">New templates start with</legend>
          <div className="space-y-4"><LookFields look={look} assets={assets} onChange={(next) => setAssets({ ...assets, look: next })} /></div>
        </fieldset>
        <div className="flex flex-wrap gap-2"><Button type="submit" disabled={saving}>{saving ? 'Saving' : 'Save brand assets'}</Button>{children}</div>
      </div>
      <iframe title="Example of a new template" sandbox="" srcDoc={example} className="h-[46rem] w-full rounded-xl border bg-white max-md:h-[32rem] md:sticky md:top-6" />
    </form>
  );
}
