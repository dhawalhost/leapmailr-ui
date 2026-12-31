'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Paperclip, Plus, X } from 'lucide-react';
import { CheckField, SelectField, TextField } from '@/components/field';
import { SampleFields } from '@/components/email/sample-fields';
import { Empty, Loading, PageHeader, Segmented } from '@/components/page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { emailAPI, emailServiceAPI, getAPIErrorMessage, templateAPI } from '@/lib/api';
import { useProjectStore } from '@/lib/store';
import { fillVariables, needsOfTemplate, type Template, type Values, variablesOf } from '@/lib/template-variables';

const MAX_FILES = 10;
const MAX_BYTES = 10 * 1024 * 1024;

const readBase64 = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
  reader.onerror = () => reject(new Error(`${file.name} could not be read`));
  reader.readAsDataURL(file);
});

export default function SendPage() {
  const router = useRouter();
  const wanted = useSearchParams().get('template');
  const { toast } = useToast();
  const currentProject = useProjectStore((state) => state.currentProject);

  const [templates, setTemplates] = useState<Template[] | null>(null);
  const [services, setServices] = useState<{ id: string; name: string; is_default: boolean }[]>([]);
  const [template, setTemplate] = useState<Template | null>(null);
  const [people, setPeople] = useState([{ email: '', name: '' }]);
  const [subject, setSubject] = useState('');
  const [values, setValues] = useState<Values>({});
  const [service, setService] = useState('');
  const [replyTemplate, setReplyTemplate] = useState('');
  const [track, setTrack] = useState(true);
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [at, setAt] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const attempt = useRef({ body: '', key: '' });

  const choose = (t: Template | null) => {
    setTemplate(t);
    setSubject(t?.subject ?? '');
    setValues(t ? { ...Object.fromEntries(needsOfTemplate(t).variables.map((v) => [v, ''])), ...Object.fromEntries(Object.keys(needsOfTemplate(t).lists).map((v) => [v, []])) } : {});
    setReplyTemplate(t?.auto_reply_enabled ? t.auto_reply_template_id ?? '' : '');
  };

  useEffect(() => {
    let current = true;
    const params = currentProject ? { project_id: currentProject.id } : {};
    Promise.all([templateAPI.list({ ...params, is_active: true, limit: 500 }), emailServiceAPI.list(params)])
      .then(([t, s]) => {
        if (!current) return;
        const list: Template[] = t.data.data ?? [];
        setTemplates(list);
        setServices(s.data.services ?? []);
        setService('');
        choose(list.find((x) => x.id === wanted) ?? null);
      })
      .catch((err) => {
        if (!current) return;
        setTemplates([]);
        setError(getAPIErrorMessage(err, 'Your templates could not be loaded.'));
      });
    return () => {
      current = false;
    };
  }, [currentProject, wanted]);

  const addFiles = (added: FileList | null) => {
    const next = [...files, ...Array.from(added ?? [])];
    if (next.length > MAX_FILES) return setError(`You can attach up to ${MAX_FILES} files.`);
    if (next.reduce((total, f) => total + f.size, 0) > MAX_BYTES) return setError('Attachments can be up to 10 MB in total.');
    setError('');
    setFiles(next);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const to = people.filter((p) => p.email.trim());
    if (!template) return setError('Choose a template.');
    if (when === 'later' && !(new Date(at).getTime() > Date.now())) return setError('Choose a time in the future.');
    setError('');
    setSending(true);
    // The same key is reused if someone presses Send again after a network
    // error, so nobody gets the email twice.
    const body = JSON.stringify([to, subject, template.id, values, service, when === 'later' && at, files.map((f) => [f.name, f.size, f.lastModified])]);
    if (attempt.current.body !== body) attempt.current = { body, key: crypto.randomUUID() };
    try {
      const attachments = await Promise.all(files.map(async (f) => ({ filename: f.name, content_type: f.type || 'text/plain', size: f.size, content: await readBase64(f) })));
      for (const [i, person] of to.entries()) {
        await emailAPI.send({
          to_email: person.email.trim(),
          to_name: person.name,
          subject,
          template_id: template.id,
          template_params: values,
          service_id: service || undefined,
          enable_tracking: track,
          auto_reply_enabled: Boolean(replyTemplate),
          auto_reply_template_id: replyTemplate || undefined,
          attachments: attachments.length > 0 ? attachments : undefined,
          schedule_at: when === 'later' ? new Date(at).toISOString() : undefined,
          idempotency_key: `${attempt.current.key}-${i}`,
        });
      }
      const count = to.length === 1 ? 'Email' : `${to.length} emails`;
      toast({ title: `${count} ${when === 'later' ? 'scheduled' : 'on the way'}` });
      router.push('/dashboard/emails');
    } catch (err) {
      setError(getAPIErrorMessage(err, 'The email could not be sent. Check your connection and try again.'));
      setSending(false);
    }
  };

  if (!templates) return <Loading label="Loading templates" />;
  if (services.length === 0 || templates.length === 0) {
    const missing = services.length === 0;
    return (
      <>
        <PageHeader title="Send an email" />
        <Empty title={missing ? 'Connect a provider first' : 'Write a template first'}>
          <p>{error || (missing ? 'LeapMailr sends through an email account you already have.' : 'Every email starts from a template, so you can reuse it from your code later.')}</p>
          <Button asChild><Link href={missing ? '/dashboard/services' : '/dashboard/templates'}>{missing ? 'Go to providers' : 'Go to templates'}</Link></Button>
        </Empty>
      </>
    );
  }

  const main = services.find((s) => s.is_default);

  return (
    <>
      <PageHeader title="Send an email" />
      <form onSubmit={send} className="grid gap-x-10 gap-y-8 lg:grid-cols-[1fr_26rem]">
        <div className="min-w-0 space-y-6">
          <SelectField label="Template" required value={template?.id ?? ''} onChange={(e) => choose(templates.find((t) => t.id === e.target.value) ?? null)}>
            <option value="" disabled>Choose a template</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </SelectField>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">To</legend>
            <div className="space-y-2">
              {people.map((p, i) => {
                const set = (patch: Partial<typeof p>) => setPeople(people.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                return (
                  <div key={i} className="flex gap-2">
                    <Input type="email" required aria-label="Email address" placeholder="name@example.com" className="min-w-0 flex-[3]" value={p.email} onChange={(e) => set({ email: e.target.value })} />
                    <Input aria-label="Name (optional)" placeholder="Name" className="min-w-0 flex-[2]" value={p.name} onChange={(e) => set({ name: e.target.value })} />
                    {people.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label="Remove this person" onClick={() => setPeople(people.filter((_, j) => j !== i))}><X /></Button>}
                  </div>
                );
              })}
            </div>
            <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={() => setPeople([...people, { email: '', name: '' }])}><Plus aria-hidden />Add another person</Button>
            {people.length > 1 && <p className="mt-1 text-sm text-muted-foreground">Each person gets their own email and can&apos;t see the others.</p>}
          </fieldset>

          <TextField label="Subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />

          {template && variablesOf(template).length > 0 && (
            <fieldset>
              <legend className="mb-3 font-semibold">Fill in the details</legend>
              <SampleFields wide needs={needsOfTemplate(template)} values={values} onChange={setValues} />
              {Object.values(values).some((v) => !v) && <p className="mt-2 text-sm text-muted-foreground">Anything you leave empty is blank in the email.</p>}
            </fieldset>
          )}

          <fieldset className="space-y-4 border-t pt-6">
            <legend className="sr-only">Options</legend>
            <div>
              <p className="mb-2 text-sm font-medium">When</p>
              <div className="flex flex-wrap items-center gap-3">
                <Segmented label="When" value={when} onChange={setWhen} options={[{ value: 'now', label: 'Now' }, { value: 'later', label: 'Later' }]} />
                {when === 'later' && <Input type="datetime-local" required aria-label="Send at" className="w-auto" value={at} onChange={(e) => setAt(e.target.value)} />}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField label="Send through" value={service} onChange={(e) => setService(e.target.value)} hint="Backups are still used if it fails.">
                <option value="">{main ? `${main.name} (main)` : 'Main provider'}</option>
                {services.filter((s) => !s.is_default).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </SelectField>
              <SelectField label="Follow-up email" value={replyTemplate} onChange={(e) => setReplyTemplate(e.target.value)} hint="Sent to the same person right after.">
                <option value="">None</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </SelectField>
            </div>
            <div>
              <input ref={fileInput} type="file" multiple hidden accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
              {files.length > 0 && (
                <ul className="mb-2 divide-y rounded-lg border bg-card">
                  {files.map((f, i) => (
                    <li key={i} className="flex items-center gap-3 py-1 pl-3 pr-1">
                      <span className="min-w-0 flex-1 truncate">{f.name}</span>
                      <span className="text-sm text-muted-foreground">{Math.max(1, Math.round(f.size / 1024)).toLocaleString()} KB</span>
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X /></Button>
                    </li>
                  ))}
                </ul>
              )}
              <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()}><Paperclip aria-hidden />Attach files</Button>
            </div>
            <CheckField label="Track opens and clicks" checked={track} onChange={(e) => setTrack(e.target.checked)} />
          </fieldset>

          {error && <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive">{error}</p>}
          <Button type="submit" size="lg" disabled={sending}>{sending ? 'Sending' : when === 'later' ? 'Schedule email' : 'Send email'}</Button>
        </div>

        <div className="min-w-0">
          <div className="mb-1.5 flex justify-between text-sm">
            <h2 className="font-medium">Preview</h2>
            {template && <Link href={`/dashboard/templates/${template.id}/edit`} className="rounded font-medium text-primary hover:underline">Edit template</Link>}
          </div>
          <div className="overflow-hidden rounded-xl border bg-card lg:sticky lg:top-6">
            <p className="truncate border-b px-4 py-3 font-medium">{fillVariables(subject, values, false) || 'No subject'}</p>
            {template
              ? <iframe title="Email preview" sandbox="" srcDoc={fillVariables(template.html_content ?? '', values)} className="h-[32rem] w-full bg-white" />
              : <p className="px-4 py-24 text-center text-muted-foreground">Choose a template to see the email</p>}
          </div>
        </div>
      </form>
    </>
  );
}
