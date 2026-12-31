'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Alerts } from '@/components/alerts';
import { CheckField, SelectField, TextField } from '@/components/field';
import { FormApps, type App } from '@/components/form-apps';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Empty, Loading, PageHeader, rows } from '@/components/page';
import { RowMenu } from '@/components/row-menu';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useCopy } from '@/hooks/use-copy';
import { api, apiBaseURL, formAPI, templateAPI } from '@/lib/api';
import { useProjectStore } from '@/lib/store';

interface Form {
  id: string;
  name: string;
  form_key: string;
  to_email: string;
  project_id?: string;
  service_id?: string;
  template_id?: string;
  captcha_config_id?: string;
  allowed_domains: string[] | null;
  collect_contacts: boolean;
  accept_files: boolean;
  is_active: boolean;
  submission_count: number;
  keep_days: number;
  destinations?: App[];
}

const blank = { id: '', name: '', to_email: '', template_id: '', captcha_config_id: '', domains: '', collect_contacts: false, accept_files: false, is_active: true, keep_days: 365 };
type Draft = typeof blank;

const snippet = (form: Form) => `<form action="${apiBaseURL}/f/${form.form_key}" method="post"${form.accept_files ? ' enctype="multipart/form-data"' : ''}>
  <label>Email <input type="email" name="email" required></label>
  <label>Message <textarea name="message" required></textarea></label>${form.accept_files ? '\n  <label>Files <input type="file" name="files" multiple></label>' : ''}
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <button>Send</button>
</form>`;

export default function FormsPage() {
  const act = useAction();
  const copy = useCopy();
  const currentProject = useProjectStore((state) => state.currentProject);
  const [forms, setForms] = useState<Form[] | null>(null);
  const [templates, setTemplates] = useState<{ id: string; name: string }[]>([]);
  const [captchas, setCaptchas] = useState<{ id: string; provider: string; site_key: string }[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [appsOf, setAppsOf] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);

  const load = useCallback(async () => {
    const ok = await act(async () => {
      const [f, t, c] = await Promise.all([formAPI.list(), templateAPI.list({ limit: 200 }), api.get('/captcha')]);
      setForms(f.data.forms ?? []);
      setTemplates(t.data.data ?? []);
      setCaptchas(c.data.captcha_configs ?? []);
    }, 'Forms could not be loaded');
    if (!ok) setForms((f) => f ?? []);
  }, [act]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const existing = forms?.find((f) => f.id === draft.id);
    const body = {
      name: draft.name,
      to_email: draft.to_email,
      project_id: existing ? existing.project_id : currentProject?.id,
      service_id: existing?.service_id,
      template_id: draft.template_id || undefined,
      captcha_config_id: draft.captcha_config_id || undefined,
      allowed_domains: draft.domains.split(/[\s,]+/).filter(Boolean),
      collect_contacts: draft.collect_contacts,
      accept_files: draft.accept_files,
      is_active: draft.is_active,
      keep_days: draft.keep_days,
    };
    if (!(await act(() => (existing ? formAPI.update(existing.id, body) : formAPI.create(body)), 'The form was not saved', 'Form saved'))) return;
    setDraft(null);
    await load();
  };

  const remove = (form: Form) => setQuestion({
    title: `Delete ${form.name}?`,
    description: 'The form on your website will stop working straight away, and its messages are deleted from your inbox.',
    action: 'Delete form',
    run: async () => {
      if (await act(() => formAPI.delete(form.id), `${form.name} was not deleted`, `${form.name} was deleted`)) await load();
    },
  });

  const edit = (form: Form) => setDraft({
    id: form.id, name: form.name, to_email: form.to_email, template_id: form.template_id ?? '', captcha_config_id: form.captcha_config_id ?? '',
    domains: (form.allowed_domains ?? []).join(', '), collect_contacts: form.collect_contacts, accept_files: form.accept_files, is_active: form.is_active, keep_days: form.keep_days,
  });

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  return (
    <>
      <PageHeader title="Forms" description="Get an email when someone fills in a form on your website. Your site needs no server code.">
        <Button onClick={() => setDraft(blank)}><Plus aria-hidden />New form</Button>
      </PageHeader>

      <Alerts kind="forward" />
      {!forms ? <Loading label="Loading forms" /> : forms.length === 0 ? (
        <Empty title="No forms yet">
          <p>Create one, then paste its HTML into your website.</p>
          <Button onClick={() => setDraft(blank)}>New form</Button>
        </Empty>
      ) : (
        <ul className={rows}>
          {forms.map((form) => (
            <li key={form.id} className="p-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="truncate font-semibold">{form.name}{!form.is_active && <span className="ml-2 font-normal text-muted-foreground">Not accepting submissions</span>}</p>
                  <p className="break-words text-[15px] text-muted-foreground">
                    {form.submission_count.toLocaleString()} {form.submission_count === 1 ? 'submission' : 'submissions'} from {form.allowed_domains?.length ? form.allowed_domains.join(', ') : 'any website'}, sent to {form.to_email}
                  </p>
                  <p className="break-words text-[15px] text-muted-foreground">
                    {form.destinations?.length ? <>Also goes to {form.destinations.map((d) => d.name).join(', ')}. </> : null}
                    <button type="button" className="rounded font-medium text-primary hover:underline" onClick={() => setAppsOf(form.id)}>
                      {form.destinations?.length ? <>Change<span className="sr-only"> the apps for {form.name}</span></> : <>Send to Slack, Discord or another app<span className="sr-only"> from {form.name}</span></>}
                    </button>
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {form.submission_count > 0 && <Button variant="outline" size="sm" asChild><Link href={`/dashboard/inbox?form=${form.id}`}>Messages</Link></Button>}
                  <Button variant="outline" size="sm" onClick={() => copy(snippet(form), 'HTML')}>Copy HTML</Button>
                  <Button variant="outline" size="sm" onClick={() => edit(form)}>Edit</Button>
                  <RowMenu label={`More for ${form.name}`} items={[{ name: 'Delete', danger: true, run: () => remove(form) }]} />
                </div>
              </div>
              <details className="mt-2">
                <summary className="w-fit rounded text-[15px] text-muted-foreground hover:text-foreground">Show HTML</summary>
                <pre className="mt-2 overflow-x-auto rounded-lg bg-muted p-4 text-sm">{snippet(form)}</pre>
              </details>
            </li>
          ))}
        </ul>
      )}

      {draft && (
        <Modal title={draft.id ? 'Edit form' : 'New form'} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-4">
            <TextField label="Name" required maxLength={255} placeholder="Contact page" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
            <TextField label="Send submissions to" type="email" required placeholder="you@company.com" value={draft.to_email} onChange={(e) => set({ to_email: e.target.value })} />
            <TextField label="Allowed websites" placeholder="example.com, shop.example.org" hint="Subdomains are included. Leave empty to accept any website." value={draft.domains} onChange={(e) => set({ domains: e.target.value })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Email layout" value={draft.template_id} onChange={(e) => set({ template_id: e.target.value })}>
                <option value="">Simple list of answers</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </SelectField>
              <SelectField label="CAPTCHA" value={draft.captcha_config_id} onChange={(e) => set({ captcha_config_id: e.target.value })}>
                <option value="">None</option>
                {captchas.map((c) => <option key={c.id} value={c.id}>{c.provider === 'hcaptcha' ? 'hCaptcha' : 'reCAPTCHA'} ({c.site_key.slice(0, 8)}…)</option>)}
              </SelectField>
            </div>
            <SelectField label="Keep messages in your inbox for" value={draft.keep_days} onChange={(e) => set({ keep_days: Number(e.target.value) })}>
              {[...new Set([30, 90, 365, 0, draft.keep_days])].map((d) => <option key={d} value={d}>{d === 365 ? 'One year' : d === 0 ? 'Until I delete them' : `${d} days`}</option>)}
            </SelectField>
            <CheckField label="Save people as contacts" checked={draft.collect_contacts} onChange={(e) => set({ collect_contacts: e.target.checked })} />
            <CheckField label="Let people attach files" hint="Up to 5 files and 10 MB in a message. Copy the HTML again after you turn this on." checked={draft.accept_files} onChange={(e) => set({ accept_files: e.target.checked })} />
            <CheckField label="Accept submissions" checked={draft.is_active} onChange={(e) => set({ is_active: e.target.checked })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </Modal>
      )}
      {forms?.filter((f) => f.id === appsOf).map((f) => <FormApps key={f.id} form={f.id} name={f.name} apps={f.destinations ?? []} onChange={load} onClose={() => setAppsOf('')} />)}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
