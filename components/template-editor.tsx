'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { AreaField, TextField } from '@/components/field';
import { Segmented } from '@/components/page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { api, templateAPI } from '@/lib/api';
import { useProjectStore } from '@/lib/store';
import { fillVariables, findVariables, type Template, variablesOf } from '@/lib/template-variables';

interface Version {
  id: string;
  version: number;
  subject: string;
  created_at: string;
  is_active: boolean;
}

/** Edits a saved template, or creates one from `initial` when it has no id. */
export function TemplateEditor({ initial }: { initial: Partial<Template> }) {
  const router = useRouter();
  const act = useAction();
  const [draft, setDraft] = useState({
    name: initial.name ?? '', subject: initial.subject ?? '', html_content: initial.html_content ?? '', text_content: initial.text_content ?? '',
  });
  const [body, setBody] = useState<'html' | 'text'>('html');
  const [versions, setVersions] = useState<Version[]>([]);
  const [saving, setSaving] = useState(false);
  const variables = findVariables(draft.subject, draft.html_content, draft.text_content);
  const blank = Object.fromEntries(variables.map((v) => [v, '']));

  const loadVersions = useCallback(async () => {
    if (initial.id) await act(async () => setVersions((await api.get(`/templates/${initial.id}/versions`)).data.data ?? []), 'Earlier versions could not be loaded');
  }, [act, initial.id]);
  useEffect(() => {
    void loadVersions();
  }, [loadVersions]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    // Keeps saved names that findVariables can't see but the text still uses, such as in a loop.
    const text = `${draft.subject}\n${draft.html_content}\n${draft.text_content}`;
    const kept = initial.id ? variablesOf({ id: '', name: '', subject: '', variables: initial.variables }).filter((v) => text.includes(`.${v}`)) : [];
    const data = { ...draft, variables: JSON.stringify([...new Set([...variables, ...kept])]) };
    const ok = await act(
      () => (initial.id ? templateAPI.update(initial.id, data) : templateAPI.create({ ...data, project_id: useProjectStore.getState().currentProject?.id })),
      'The template was not saved',
      'Template saved',
    );
    setSaving(false);
    if (ok) router.push('/dashboard/templates');
  };

  const restore = async (v: Version) => {
    const ok = await act(async () => {
      await api.post(`/templates/${initial.id}/versions/${v.version}/restore`);
      const { data } = (await templateAPI.get(initial.id!)).data;
      setDraft({ name: data.name, subject: data.subject, html_content: data.html_content ?? '', text_content: data.text_content ?? '' });
    }, 'That version was not restored', `Version ${v.version} is back in use`);
    if (ok) await loadVersions();
  };

  const set = (key: keyof typeof draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft({ ...draft, [key]: e.target.value });

  return (
    <form onSubmit={save}>
      <Link href="/dashboard/templates" className="mb-4 inline-flex items-center gap-1 rounded text-[15px] text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" aria-hidden />Templates</Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{initial.id ? initial.name : 'New template'}</h1>
        <Button type="submit" disabled={saving}>{initial.id ? 'Save changes' : 'Create template'}</Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <TextField label="Name" required placeholder="Password reset" hint="Only you see this." value={draft.name} onChange={set('name')} />
          <TextField label="Subject" required placeholder="Reset your password" value={draft.subject} onChange={set('subject')} />
          <div>
            <Segmented label="Version of the email" value={body} onChange={setBody} options={[{ value: 'html', label: 'HTML' }, { value: 'text', label: 'Plain text' }]} />
            {body === 'html'
              ? <AreaField key="html" className="mt-3" label="HTML" spellCheck={false} value={draft.html_content} onChange={set('html_content')} inputClassName="h-[28rem] font-mono text-sm" />
              : <AreaField key="text" className="mt-3" label="Plain text" hint="Shown by mail apps that don't display HTML." value={draft.text_content} onChange={set('text_content')} inputClassName="h-[28rem] font-mono text-sm" />}
          </div>
          <div className="text-[15px]">
            {variables.length > 0 ? (
              <p className="flex flex-wrap items-center gap-1.5"><span className="mr-1 text-muted-foreground">You fill in when sending:</span>{variables.map((v) => <Badge key={v} variant="secondary">{v}</Badge>)}</p>
            ) : <p className="text-muted-foreground">Write {'{{.name}}'} anywhere to fill in a different name for each email.</p>}
          </div>
        </div>

        <div>
          <h2 className="mb-1.5 text-sm font-medium">Preview</h2>
          <div className="overflow-hidden rounded-xl border bg-card lg:sticky lg:top-6">
            <p className="truncate border-b px-4 py-3 font-medium">{fillVariables(draft.subject, blank) || 'No subject'}</p>
            {body === 'html'
              ? <iframe title="Email preview" sandbox="" srcDoc={fillVariables(draft.html_content, blank)} className="h-[34rem] w-full bg-white" />
              : <pre className="h-[34rem] overflow-auto whitespace-pre-wrap p-4 text-sm">{fillVariables(draft.text_content, blank)}</pre>}
          </div>
        </div>
      </div>

      {versions.some((v) => !v.is_active) && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">Earlier versions</h2>
          <ul className="divide-y rounded-xl border bg-card">
            {versions.filter((v) => !v.is_active).map((v) => (
              <li key={v.id} className="flex items-center gap-4 px-4 py-3">
                <p className="min-w-0 flex-1 truncate"><span className="font-medium">Version {v.version}</span> <span className="text-muted-foreground">from {new Date(v.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span></p>
                <Button type="button" variant="outline" size="sm" onClick={() => restore(v)}>Restore</Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </form>
  );
}
