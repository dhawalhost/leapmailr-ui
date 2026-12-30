'use client';

import { useState } from 'react';
import { SelectField, TextField } from '@/components/field';
import { Modal } from '@/components/modal';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useCopy } from '@/hooks/use-copy';
import { formAPI } from '@/lib/api';
import { useAttention } from '@/lib/attention';

export interface App {
  id: string;
  kind: string;
  name: string;
}

const kinds: Record<string, { label: string; address: string; placeholder: string; name: string; hint: string }> = {
  slack: { label: 'Slack', address: 'Slack webhook address', placeholder: 'https://hooks.slack.com/services/…', name: '#website-leads', hint: 'In Slack, create an app, turn on Incoming Webhooks and pick a channel. Then copy the address it gives you.' },
  discord: { label: 'Discord', address: 'Discord webhook address', placeholder: 'https://discord.com/api/webhooks/…', name: '#website-leads', hint: 'In Discord, open the settings of a channel, then Integrations, then Webhooks. Create one and copy its URL.' },
  webhook: { label: 'Another web address', address: 'Web address', placeholder: 'https://example.com/messages', name: 'Our CRM', hint: 'For your own server, Zapier, Make, n8n and similar. Each message is sent there as JSON.' },
};
const MAX = 5;

/** Other apps that get a copy of every message from one form. */
export function FormApps({ form, name, apps, onChange, onClose }: { form: string; name: string; apps: App[]; onChange: () => Promise<void>; onClose: () => void }) {
  const act = useAction();
  const copy = useCopy();
  const refreshAlerts = useAttention((s) => s.load);
  const [draft, setDraft] = useState({ kind: 'slack', name: '', address: '' });
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState('');
  const [adding, setAdding] = useState(apps.length === 0);
  const kind = kinds[draft.kind];

  const run = async (what: string, call: () => Promise<unknown>, problem: string, done: string) => {
    setBusy(what);
    const ok = await act(call, problem, done);
    if (ok) await Promise.all([onChange(), refreshAlerts()]);
    setBusy('');
    return ok;
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await run('add', async () => setSecret((await formAPI.addApp(form, draft)).data.secret ?? ''), 'The app was not added', 'New messages will go there too');
    if (!ok) return;
    setDraft({ kind: draft.kind, name: '', address: '' });
    setAdding(false);
  };

  return (
    <Modal title={`Other apps for ${name}`} description="New messages are saved in your inbox, emailed to you, and sent to each app here." onClose={onClose}>
      <div className="space-y-5">
        {apps.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {apps.map((app) => (
              <li key={app.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                <div className="min-w-0 flex-1 basis-32">
                  <p className="break-words font-medium">{app.name}</p>
                  {kinds[app.kind]?.label !== app.name && <p className="text-sm text-muted-foreground">{kinds[app.kind]?.label ?? app.kind}</p>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" disabled={busy !== ''} onClick={() => run(app.id, () => formAPI.testApp(form, app.id), 'The test did not arrive', `Test sent to ${app.name}`)}>{busy === app.id ? 'Sending' : 'Send a test'}</Button>
                  <Button size="sm" variant="outline" disabled={busy !== ''} onClick={() => run('remove', () => formAPI.removeApp(form, app.id), 'It was not removed', `${app.name} gets no more messages`)}>Remove</Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {secret && (
          <div className="rounded-lg bg-muted p-4">
            <p className="font-medium">Signing secret</p>
            <p className="mt-1 text-[15px] text-muted-foreground">Your server can use it to check that a request came from LeapMailr. Copy it now if you need it, because it is shown only once.</p>
            <div className="mt-3 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded bg-card px-3 py-2 text-sm">{secret}</code>
              <Button size="sm" variant="outline" onClick={() => copy(secret, 'Secret')}>Copy</Button>
            </div>
          </div>
        )}

        {adding ? (
          <form onSubmit={add} className="space-y-4">
            <SelectField label="App" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
              {Object.entries(kinds).map(([value, k]) => <option key={value} value={value}>{k.label}</option>)}
            </SelectField>
            <TextField label={kind.address} hint={kind.hint} type="url" required maxLength={2000} autoComplete="off" placeholder={kind.placeholder} value={draft.address} onChange={(e) => setDraft({ ...draft, address: e.target.value })} />
            <TextField label="Name" hint="Optional. Shown in your inbox." maxLength={60} placeholder={kind.name} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => (apps.length ? setAdding(false) : onClose())}>Cancel</Button>
              <Button type="submit" disabled={busy !== ''}>{busy === 'add' ? 'Adding' : 'Add app'}</Button>
            </div>
          </form>
        ) : (
          <div className="flex justify-end gap-2">
            {apps.length < MAX ? <Button variant="outline" onClick={() => { setSecret(''); setAdding(true); }}>Add another app</Button> : <p className="mr-auto self-center text-[15px] text-muted-foreground">{MAX} apps is the most a form can have.</p>}
            <Button onClick={onClose}>Done</Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
