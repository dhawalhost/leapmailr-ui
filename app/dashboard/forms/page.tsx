'use client';

import { useCallback, useEffect, useState } from 'react';
import { Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { api, apiBaseURL, formAPI, getAPIErrorMessage, templateAPI } from '@/lib/api';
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
  is_active: boolean;
  submission_count: number;
}

const blank = { id: '', name: '', to_email: '', template_id: '', captcha_config_id: '', domains: '', collect_contacts: false, is_active: true };
type Draft = typeof blank;

const snippet = (form: Form) => `<form action="${apiBaseURL}/f/${form.form_key}" method="post">
  <label>Email <input type="email" name="email" required></label>
  <label>Message <textarea name="message" required></textarea></label>
  <input type="text" name="_gotcha" style="display:none" tabindex="-1" autocomplete="off">
  <button>Send</button>
</form>`;

const select = 'mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm';

export default function FormsPage() {
  const { toast } = useToast();
  const { currentProject } = useProjectStore();
  const [forms, setForms] = useState<Form[]>([]);
  const [templates, setTemplates] = useState<{ id: string; name: string }[]>([]);
  const [captchas, setCaptchas] = useState<{ id: string; provider: string; site_key: string }[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);

  const fail = useCallback((error: unknown, message: string) =>
    toast({ title: 'Error', description: getAPIErrorMessage(error, message), variant: 'destructive' }), [toast]);

  const load = useCallback(async () => {
    try {
      const [f, t, c] = await Promise.all([formAPI.list(), templateAPI.list({ limit: 200 }), api.get('/captcha')]);
      setForms(f.data.forms ?? []);
      setTemplates(t.data.data ?? []);
      setCaptchas(c.data.captcha_configs ?? []);
    } catch (error) {
      fail(error, 'Forms could not be loaded');
    } finally {
      setLoading(false);
    }
  }, [fail]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const existing = forms.find((f) => f.id === draft.id);
    const body = {
      name: draft.name,
      to_email: draft.to_email,
      project_id: existing ? existing.project_id : currentProject?.id,
      service_id: existing?.service_id,
      template_id: draft.template_id || undefined,
      captcha_config_id: draft.captcha_config_id || undefined,
      allowed_domains: draft.domains.split(/[\s,]+/).filter(Boolean),
      collect_contacts: draft.collect_contacts,
      is_active: draft.is_active,
    };
    try {
      await (existing ? formAPI.update(existing.id, body) : formAPI.create(body));
      setDraft(null);
      await load();
    } catch (error) {
      fail(error, 'The form could not be saved');
    }
  };

  const remove = async (form: Form) => {
    if (!confirm(`Delete "${form.name}"? Your website's form will stop working.`)) return;
    try {
      await formAPI.delete(form.id);
      await load();
    } catch (error) {
      fail(error, 'The form could not be deleted');
    }
  };

  const copy = async (form: Form) => {
    await navigator.clipboard.writeText(snippet(form));
    toast({ title: 'HTML copied' });
  };

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Forms</h1>
          <p className="mt-1 text-muted-foreground">Get an email when someone fills in a form on your website. No server needed.</p>
        </div>
        {!draft && <Button onClick={() => setDraft(blank)}><Plus className="mr-2 h-4 w-4" />New form</Button>}
      </div>

      {draft && (
        <Card>
          <CardHeader><CardTitle>{draft.id ? 'Edit form' : 'New form'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="name">Name</Label>
                <Input id="name" required maxLength={255} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Contact page" />
              </div>
              <div>
                <Label htmlFor="to">Send submissions to</Label>
                <Input id="to" type="email" required value={draft.to_email} onChange={(e) => set({ to_email: e.target.value })} placeholder="you@company.com" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="domains">Allowed websites</Label>
                <Input id="domains" value={draft.domains} onChange={(e) => set({ domains: e.target.value })} placeholder="example.com, shop.example.org" />
                <p className="mt-1 text-xs text-muted-foreground">Subdomains are included. If this is empty, any website can submit the form.</p>
              </div>
              <div>
                <Label htmlFor="template">Email layout</Label>
                <select id="template" className={select} value={draft.template_id} onChange={(e) => set({ template_id: e.target.value })}>
                  <option value="">Simple list of answers</option>
                  {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <Label htmlFor="captcha">CAPTCHA</Label>
                <select id="captcha" className={select} value={draft.captcha_config_id} onChange={(e) => set({ captcha_config_id: e.target.value })}>
                  <option value="">None</option>
                  {captchas.map((c) => <option key={c.id} value={c.id}>{c.provider === 'hcaptcha' ? 'hCaptcha' : 'reCAPTCHA'} ({c.site_key.slice(0, 8)}…)</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.collect_contacts} onChange={(e) => set({ collect_contacts: e.target.checked })} />Save people as contacts</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.is_active} onChange={(e) => set({ is_active: e.target.checked })} />Accept submissions</label>
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit">Save</Button>
                <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {!loading && forms.length === 0 && !draft && (
        <Card><CardContent className="py-12 text-center text-muted-foreground">Create a form, then paste its HTML into your website.</CardContent></Card>
      )}

      {forms.map((form) => (
        <Card key={form.id}>
          <CardContent className="space-y-4 pt-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="flex items-center gap-3 text-lg font-semibold">{form.name}{!form.is_active && <Badge variant="outline">Off</Badge>}</h2>
                <p className="break-words text-sm text-muted-foreground">
                  To {form.to_email} from {form.allowed_domains?.length ? form.allowed_domains.join(', ') : 'any website'}. {form.submission_count} {form.submission_count === 1 ? 'submission' : 'submissions'}.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => copy(form)}><Copy className="mr-2 h-4 w-4" />Copy HTML</Button>
                <Button variant="outline" size="sm" aria-label={`Edit ${form.name}`} onClick={() => setDraft({
                  id: form.id, name: form.name, to_email: form.to_email, template_id: form.template_id ?? '', captcha_config_id: form.captcha_config_id ?? '',
                  domains: (form.allowed_domains ?? []).join(', '), collect_contacts: form.collect_contacts, is_active: form.is_active,
                })}><Pencil className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" aria-label={`Delete ${form.name}`} onClick={() => remove(form)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-background p-4 text-xs leading-relaxed">{snippet(form)}</pre>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
