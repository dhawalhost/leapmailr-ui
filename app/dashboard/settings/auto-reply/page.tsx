'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { AreaField, CheckField, SelectField, TextField } from '@/components/field';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Empty, Loading, PageHeader, rows } from '@/components/page';
import { RowMenu } from '@/components/row-menu';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface AutoReply {
  id: string;
  email_service_id: string;
  name: string;
  subject: string;
  body: string;
  from_email: string;
  from_name: string;
  reply_to: string;
  is_active: boolean;
  trigger_on_form: boolean;
  trigger_on_api: boolean;
  include_variables: boolean;
  delay_seconds: number;
}

const NONE = '00000000-0000-0000-0000-000000000000';
const blank: AutoReply = {
  id: '', email_service_id: '', name: '', subject: '', body: '', from_email: '', from_name: '', reply_to: '',
  is_active: true, trigger_on_form: true, trigger_on_api: false, include_variables: true, delay_seconds: 0,
};

const triggers = (a: AutoReply) => [a.trigger_on_form && 'a form is submitted', a.trigger_on_api && 'your code sends an email'].filter(Boolean).join(' or ');

export default function AutoReplyPage() {
  const act = useAction();
  const [list, setList] = useState<AutoReply[] | null>(null);
  const [services, setServices] = useState<{ id: string; name: string }[]>([]);
  const [draft, setDraft] = useState<AutoReply | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  const load = useCallback(async () => {
    const ok = await act(async () => {
      const [a, s] = await Promise.all([api.get('/autoreplies'), api.get('/email-services')]);
      setList(a.data.autoreplies ?? []);
      setServices(s.data.services ?? []);
    }, 'Auto-replies could not be loaded');
    if (!ok) setList((l) => l ?? []);
  }, [act]);
  useEffect(() => {
    void load();
  }, [load]);

  const change = async (request: () => Promise<unknown>, failed: string, done: string) => {
    const ok = await act(request, failed, done);
    if (ok) await load();
    return ok;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { id, ...body } = draft;
    if (await change(() => (id ? api.put(`/autoreplies/${id}`, body) : api.post('/autoreplies', body)), 'The auto-reply was not saved', 'Auto-reply saved')) setDraft(null);
  };

  const testTo = useAuthStore((state) => state.user?.email) ?? '';
  const set = (patch: Partial<AutoReply>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  return (
    <>
      <PageHeader title="Auto-replies" description="An email that goes out by itself, such as “Thanks, we got your message”. Blocked addresses don't get one.">
        <Button onClick={() => setDraft(blank)}><Plus aria-hidden />New auto-reply</Button>
      </PageHeader>
      {!list ? <Loading label="Loading auto-replies" /> : list.length === 0 ? <Empty title="No auto-replies yet">Create one to answer people as soon as they fill in a form.</Empty> : (
        <ul className={rows}>
          {list.map((a) => (
            <li key={a.id} className="flex items-center gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{a.name}{!a.is_active && <span className="ml-2 font-normal text-muted-foreground">Turned off</span>}</p>
                <p className="text-[15px] text-muted-foreground">{triggers(a) ? `Sent ${a.delay_seconds > 0 ? `${a.delay_seconds} seconds after` : 'when'} ${triggers(a)}` : 'Never sent, because nothing starts it'}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setDraft({ ...a, email_service_id: a.email_service_id === NONE ? '' : a.email_service_id })}>Edit</Button>
              <RowMenu label={`More for ${a.name}`} items={[
                { name: 'Send me a test', run: () => void act(() => api.post(`/autoreplies/${a.id}/test`, { test_email: testTo }), 'The test was not sent', `Test sent to ${testTo}`) },
                { name: a.is_active ? 'Turn off' : 'Turn on', run: () => void change(() => api.put(`/autoreplies/${a.id}`, { is_active: !a.is_active }), 'The auto-reply was not changed', a.is_active ? 'Auto-reply turned off' : 'Auto-reply turned on') },
                { name: 'Delete', danger: true, run: () => setQuestion({
                  title: `Delete ${a.name}?`, description: 'People will stop getting this reply.', action: 'Delete auto-reply',
                  run: () => change(() => api.delete(`/autoreplies/${a.id}`), 'The auto-reply was not deleted', 'Auto-reply deleted'),
                }) },
              ]} />
            </li>
          ))}
        </ul>
      )}
      {draft && (
        <Modal title={draft.id ? 'Edit auto-reply' : 'New auto-reply'} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-4">
            <TextField label="Name" required placeholder="Contact form reply" hint="Only you see this." value={draft.name} onChange={(e) => set({ name: e.target.value })} />
            <fieldset className="space-y-2">
              <legend className="mb-1.5 text-sm font-medium">Send it when</legend>
              <CheckField label="Someone submits a form" checked={draft.trigger_on_form} onChange={(e) => set({ trigger_on_form: e.target.checked })} />
              <CheckField label="Your code sends an email" checked={draft.trigger_on_api} onChange={(e) => set({ trigger_on_api: e.target.checked })} />
            </fieldset>
            <TextField label="Subject" required placeholder="We got your message" value={draft.subject} onChange={(e) => set({ subject: e.target.value })} />
            <AreaField label="Message" required placeholder={'Hi {{name}},\n\nThanks for writing. We usually reply within a day.'} hint="Write {{name}} to use the name field of the form. Any other field works too." value={draft.body} onChange={(e) => set({ body: e.target.value })} inputClassName="h-40" />
            <details>
              <summary className="w-fit rounded text-[15px] font-medium">More options</summary>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <SelectField label="Send through" value={draft.email_service_id} onChange={(e) => set({ email_service_id: e.target.value })}>
                  <option value="">Main provider</option>
                  {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </SelectField>
                <TextField label="Wait (seconds)" type="number" min={0} value={draft.delay_seconds} onChange={(e) => set({ delay_seconds: Number(e.target.value) || 0 })} />
                <TextField label="Sender address" type="email" placeholder="The provider's" value={draft.from_email} onChange={(e) => set({ from_email: e.target.value })} />
                <TextField label="Sender name" placeholder="The provider's" value={draft.from_name} onChange={(e) => set({ from_name: e.target.value })} />
                <TextField label="Replies go to" type="email" value={draft.reply_to} onChange={(e) => set({ reply_to: e.target.value })} />
              </div>
            </details>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </Modal>
      )}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
