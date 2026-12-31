'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Redo2, Undo2 } from 'lucide-react';
import { BrandForm, saveAssets } from '@/components/email/brand-form';
import { Findings, type Output, PreviewFrame, problemText, TestDialog, usePreview } from '@/components/email/preview';
import { LineField } from '@/components/email/rich-text';
import { SampleFields } from '@/components/email/sample-fields';
import { VisualEditor } from '@/components/email/visual-editor';
import { TextField } from '@/components/field';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Loading, Segmented } from '@/components/page';
import { RowMenu } from '@/components/row-menu';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { api, projectAPI, templateAPI } from '@/lib/api';
import { check } from '@/lib/email/checks';
import { assetsOf, blankDesign, defaultBrand, type Design, readDesign } from '@/lib/email/design';
import { render } from '@/lib/email/render';
import { useProjectStore } from '@/lib/store';
import { needsOf, type Template, type Values, withPlaceholders } from '@/lib/template-variables';

const CodeEditor = dynamic(() => import('@/components/email/code-editor').then((m) => m.CodeEditor), { ssr: false, loading: () => <Loading label="Loading the editor" /> });

interface Version { id: string; version: number; created_at: string; is_active: boolean; visual?: boolean }

interface Draft {
  name: string;
  subject: string;
  /** Null for a template written as HTML. */
  design: Design | null;
  html: string;
  text: string;
  sample: Values;
}

const draftOf = (t: Partial<Template>): Draft => ({
  name: t.name ?? '', subject: t.subject ?? '', design: readDesign(t.design), html: t.html_content ?? '', text: t.text_content ?? '', sample: t.sample_data ?? {},
});

/** The browser may refuse to store things, and then there is no backup copy. */
const backup = {
  read: (key: string): { at: number; draft: Draft } | null => {
    try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
  },
  write: (key: string, draft: Draft) => { try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), draft })); } catch { /* see above */ } },
  clear: (key: string) => { try { localStorage.removeItem(key); } catch { /* see above */ } },
};

const isPhone = () => window.matchMedia('(max-width: 639px)').matches;
const watchPhone = (changed: () => void) => {
  window.addEventListener('resize', changed);
  return () => window.removeEventListener('resize', changed);
};

type Tab = 'edit' | 'text' | 'preview';

/** Edits a saved template, or creates one from `initial` when it has no id. */
export function TemplateEditor({ initial, html = false }: { initial: Partial<Template>; html?: boolean }) {
  const router = useRouter();
  const act = useAction();
  const projects = useProjectStore((s) => s.projects);
  const current = useProjectStore((s) => s.currentProject);
  const project = projects.find((p) => p.id === initial.project_id) ?? current;
  const assets = useMemo(() => assetsOf(project?.brand), [project?.brand]);

  const [draft, setDraft] = useState<Draft>(() => {
    const d = draftOf(initial);
    const start = d.design || d.html || d.text || html ? d : { ...d, design: blankDesign() };
    // A new template takes a copy of the brand assets, unless it copies one with a look of its own.
    return start.design && !start.design.look ? { ...start, design: { ...start.design, look: initial.id ? defaultBrand : assets.look } } : start;
  });
  const [saved, setSaved] = useState(() => JSON.stringify(draft));
  const [past, setPast] = useState<Design[]>([]);
  const [future, setFuture] = useState<Design[]>([]);
  const [tab, setTab] = useState<Tab>('edit');
  const [versions, setVersions] = useState<Version[]>([]);
  const [open, setOpen] = useState<'test' | 'versions' | 'brand' | null>(() => (!initial.id && draft.design && project && !project.brand ? 'brand' : null));
  const [question, setQuestion] = useState<Question | null>(null);
  const [saving, setSaving] = useState(false);
  const key = `template-draft:${initial.id ?? 'new'}`;
  const [found, setFound] = useState<{ at: number; draft: Draft } | null>(null);
  const lastStep = useRef(0);
  const phone = useSyncExternalStore(watchPhone, isPhone, () => false);

  const dirty = JSON.stringify(draft) !== saved;
  const { design } = draft;
  const brand = design?.look ?? defaultBrand;
  const output: Output = useMemo(() => {
    if (!design) return { subject: draft.subject, html_content: draft.html, text_content: draft.text };
    const made = render(design, brand, draft.subject);
    return { subject: draft.subject, html_content: made.html, text_content: made.text };
  }, [design, draft.subject, draft.html, draft.text, brand]);
  const needs = useMemo(() => needsOf(output.subject, output.html_content, output.text_content), [output]);
  const data = useMemo(() => withPlaceholders(needs, draft.sample), [needs, draft.sample]);
  const preview = usePreview(output, data);
  const source = output.subject + output.html_content;
  const findings = useMemo(() => (preview.filled ? check({ subject: preview.filled.subject, source, html: preview.filled.html, text: preview.filled.text, needs }) : []), [preview.filled, source, needs]);
  const names = [...new Set([...needs.variables, ...Object.keys(draft.sample).filter((k) => !Array.isArray(draft.sample[k])), 'name', 'email'])];

  // ---- unsaved work ----

  useEffect(() => {
    const kept = backup.read(key);
    if (kept?.draft && JSON.stringify(kept.draft) !== saved) setFound(kept);
    // Only what was there when the page opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const timer = setTimeout(() => backup.write(key, draft), 500);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('beforeunload', warn);
    };
  }, [dirty, draft, key]);

  // ---- changes ----

  const setDesign = (next: Design) => {
    // Typing makes one step for each pause, not one for each letter.
    const now = Date.now();
    if (design && now - lastStep.current > 700) setPast([...past.slice(-99), design]);
    lastStep.current = now;
    setFuture([]);
    setDraft({ ...draft, design: next });
  };
  const undo = () => {
    if (!design || past.length === 0) return;
    setFuture([design, ...future]);
    setPast(past.slice(0, -1));
    setDraft({ ...draft, design: past.at(-1)! });
    lastStep.current = 0;
  };
  const redo = () => {
    if (!design || future.length === 0) return;
    setPast([...past, design]);
    setFuture(future.slice(1));
    setDraft({ ...draft, design: future[0] });
    lastStep.current = 0;
  };

  const loadVersions = useCallback(async () => {
    if (initial.id) await act(async () => setVersions((await api.get(`/templates/${initial.id}/versions`)).data.data ?? []), 'Earlier versions could not be loaded');
  }, [act, initial.id]);
  useEffect(() => {
    void loadVersions();
  }, [loadVersions]);

  const write = async () => {
    setSaving(true);
    const body = { name: draft.name.trim(), ...output, design, sample_data: draft.sample, variables: JSON.stringify([...needs.variables, ...Object.keys(needs.lists)]) };
    let id = initial.id;
    const ok = await act(async () => {
      if (id) await templateAPI.update(id, body);
      else id = (await templateAPI.create({ ...body, project_id: project?.id })).data.data.id;
    }, 'The template was not saved', 'Template saved');
    setSaving(false);
    if (!ok) return;
    setSaved(JSON.stringify(draft));
    backup.clear(key);
    setFound(null);
    if (initial.id) await loadVersions();
    else router.replace(`/dashboard/templates/${id}/edit`);
  };

  const save = async () => {
    if (saving) return;
    if (!draft.name.trim() || !draft.subject.trim()) return act(async () => { throw new Error(draft.name.trim() ? 'Write a subject first.' : 'Give the template a name first. Only you see it.'); }, 'Not saved yet');
    // Checks what is on the screen now, which the preview may not have caught up with.
    let wrong = '';
    const fine = await act(async () => {
      const res = (await templateAPI.preview({ ...output, data })).data;
      wrong = res.problem ? problemText(res.problem) : check({ subject: res.subject, source, html: res.html, text: res.text, needs }).filter((f) => f.serious).map((f) => f.text).join('. ');
    }, 'The template was not saved');
    if (!fine) return;
    if (!wrong) return write();
    setQuestion({ title: 'Save it like this?', description: `${wrong}.`, action: 'Save anyway', cancel: 'Go back and fix it', safe: true, run: write });
  };

  const restore = async (v: Version) => {
    const ok = await act(async () => {
      await api.post(`/templates/${initial.id}/versions/${v.version}/restore`);
      const next = draftOf((await templateAPI.get(initial.id!)).data.data);
      setDraft(next);
      setSaved(JSON.stringify(next));
      setPast([]);
      setFuture([]);
      backup.clear(key);
    }, 'That version was not restored', `Version ${v.version} is back in use`);
    if (ok) {
      setOpen(null);
      await loadVersions();
    }
  };

  // Brand assets may have been changed in another tab.
  useEffect(() => {
    const refresh = () => { projectAPI.list().then((res) => useProjectStore.getState().setProjects(res.data)).catch(() => undefined); };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  const skipBrand = () => {
    setOpen(null);
    if (project) saveAssets(project, {}).catch(() => undefined); // asked again next time, at worst
  };

  // ---- keyboard ----

  const keys = useRef({ save, undo, redo });
  useEffect(() => { keys.current = { save, undo, redo }; });
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (!e.metaKey && !e.ctrlKey) return;
      const k = e.key.toLowerCase();
      // Text fields undo by themselves.
      const typing = (e.target as HTMLElement).closest?.('input, textarea, [contenteditable="true"]');
      if (k === 's') { e.preventDefault(); void keys.current.save(); }
      if (k === 'z' && !typing) { e.preventDefault(); if (e.shiftKey) keys.current.redo(); else keys.current.undo(); }
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, []);

  const older = versions.filter((v) => !v.is_active);
  const more = [
    ...(phone ? [{ name: 'Send a test', run: () => setOpen('test') }] : []),
    ...(older.length ? [{ name: 'Earlier versions', run: () => setOpen('versions') }] : []),
    ...(design ? [{ name: 'Edit as HTML', run: () => setQuestion({
      title: 'Edit this as HTML?', description: 'You get the HTML that the blocks made. After you save it, this template no longer has blocks. An earlier version with blocks can still be restored.', action: 'Edit as HTML', safe: true,
      run: () => { setDraft({ ...draft, design: null, html: output.html_content, text: output.text_content }); setTab('edit'); },
    }) }] : []),
  ];

  const sample = Object.keys(needs.lists).length + needs.variables.length > 0;
  const side = (
    <div className="space-y-6 rounded-xl border bg-card p-4">
      <section><h2 className="mb-2.5 font-semibold">Before you send it</h2><Findings findings={findings} /></section>
      {sample && (
        <section>
          <h2 className="font-semibold">Sample values</h2>
          <p className="mb-3 mt-0.5 text-sm text-muted-foreground">Used for this preview and for tests. Saved with the template.</p>
          <SampleFields needs={needs} values={draft.sample} onChange={(next) => setDraft({ ...draft, sample: next })} />
        </section>
      )}
    </div>
  );

  return (
    <>
      <Link href="/dashboard/templates" className="mb-3 inline-flex items-center gap-1 rounded text-[15px] text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" aria-hidden />Templates</Link>
      <h1 className="sr-only">{initial.id ? `Edit ${initial.name}` : 'New template'}</h1>

      {found && (
        <div role="status" className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-warning/10 px-4 py-3">
          <p className="mr-auto">You left changes here that were never saved, from {new Date(found.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}.</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={() => { setDraft(found.draft); setPast([]); setFuture([]); setFound(null); }}>Bring them back</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => { setFound(null); if (!dirty) backup.clear(key); }}>Discard</Button>
          </div>
        </div>
      )}

      <div className="mb-5 grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <TextField label="Name" placeholder="Password reset" hint="Only you see this." maxLength={255} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        <LineField label="Subject" placeholder="Reset your password" required value={draft.subject} names={names} onChange={(subject) => setDraft((d) => ({ ...d, subject }))} />
      </div>

      <div className="sticky top-14 z-30 -mx-4 mb-5 flex flex-wrap items-center gap-2 border-b bg-background px-4 py-2.5 sm:mx-0 sm:px-0 lg:top-0">
        <Segmented<Tab> label="View" value={tab} onChange={setTab} options={[{ value: 'edit', label: design ? 'Edit' : 'HTML' }, ...(design ? [] : [{ value: 'text' as const, label: 'Plain text' }]), { value: 'preview', label: 'Preview' }]} />
        {design && tab === 'edit' && (
          <div className="flex">
            <Button type="button" variant="ghost" size="icon" className="w-9" aria-label="Undo" title="Undo" disabled={past.length === 0} onClick={undo}><Undo2 /></Button>
            <Button type="button" variant="ghost" size="icon" className="w-9" aria-label="Redo" title="Redo" disabled={future.length === 0} onClick={redo}><Redo2 /></Button>
          </div>
        )}
        <div className="ml-auto flex items-center gap-2">
          {dirty && <p className="text-sm text-muted-foreground max-md:hidden">Not saved yet</p>}
          <RowMenu label="More" items={more} />
          <Button type="button" variant="outline" className="max-sm:hidden" onClick={() => setOpen('test')}>Send a test</Button>
          <Button type="button" disabled={saving || (!dirty && Boolean(initial.id))} onClick={save}>Save</Button>
        </div>
      </div>

      {tab === 'preview' ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"><PreviewFrame {...preview} />{side}</div>
      ) : design ? (
        <VisualEditor design={design} brand={brand} assets={assets} names={names} onChange={setDesign} />
      ) : (
        <div className="space-y-3">
          <CodeEditor key={tab} label={tab === 'edit' ? 'HTML' : 'Plain text'} language={tab === 'edit' ? 'html' : 'text'}
            value={tab === 'edit' ? draft.html : draft.text} problem={preview.problem?.part === (tab === 'edit' ? 'html' : 'text') ? preview.problem : null}
            onChange={(value) => setDraft((d) => (tab === 'edit' ? { ...d, html: value } : { ...d, text: value }))} />
          {preview.problem
            ? <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-[15px] text-destructive">{problemText(preview.problem)}.</p>
            : <p className="text-[15px] text-muted-foreground">{tab === 'edit' ? 'Write {{name}} anywhere to fill in something different for each email.' : 'Shown by mail apps that don’t display HTML.'}</p>}
        </div>
      )}

      {open === 'test' && <TestDialog output={output} data={data} projectID={project?.id} onClose={() => setOpen(null)} />}
      {open === 'brand' && project && design && (
        <Modal extraWide title="Add your brand first?" description={`New templates in ${project.name} will start with your logo, colors and font. Close this to skip. It stays in Settings.`} onClose={skipBrand}>
          <BrandForm project={project} onSaved={(next) => { setDraft((d) => (d.design ? { ...d, design: { ...d.design, look: next } } : d)); setOpen(null); }}>
            <Button type="button" variant="outline" onClick={skipBrand}>Skip</Button>
          </BrandForm>
        </Modal>
      )}
      {open === 'versions' && (
        <Modal title="Earlier versions" onClose={() => setOpen(null)}>
          <ul className="divide-y">
            {older.map((v) => (
              <li key={v.id} className="flex items-center gap-4 py-3">
                <p className="min-w-0 flex-1"><span className="font-medium">Version {v.version}</span> <span className="text-muted-foreground">{v.visual ? 'with blocks' : 'as HTML'}, {new Date(v.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span></p>
                <Button type="button" variant="outline" size="sm" onClick={() => restore(v)}>Restore</Button>
              </li>
            ))}
          </ul>
        </Modal>
      )}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
