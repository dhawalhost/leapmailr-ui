'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { SelectField, TextField } from '@/components/field';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Empty, Loading, PageHeader, rows } from '@/components/page';
import { RowMenu } from '@/components/row-menu';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useCopy } from '@/hooks/use-copy';
import { api, apiBaseURL } from '@/lib/api';

interface APIKey {
  id: string;
  name: string;
  description: string;
  private_key?: string;
  permissions: string[];
  is_active: boolean;
  rate_limit: number;
  usage_count: number;
  last_used_at: string | null;
  revoked_at: string | null;
}

const blank = { name: '', access: 'send', rate_limit: '100' };
const date = (value: string) => new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });

const example = `curl ${apiBaseURL}/email/send \\
  -H "Authorization: Bearer YOUR_KEY" \\
  -H "Idempotency-Key: order-1234" \\
  -H "Content-Type: application/json" \\
  -d '{"template_id": "TEMPLATE_ID", "to_email": "customer@example.com"}'`;

export default function APIKeysPage() {
  const act = useAction();
  const copy = useCopy();
  const [keys, setKeys] = useState<APIKey[] | null>(null);
  const [draft, setDraft] = useState<typeof blank | null>(null);
  const [fresh, setFresh] = useState<APIKey | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  const load = useCallback(async () => {
    const ok = await act(async () => setKeys((await api.get('/api-keys')).data.keys ?? []), 'API keys could not be loaded');
    if (!ok) setKeys((k) => k ?? []);
  }, [act]);
  useEffect(() => {
    void load();
  }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const body = { name: draft.name, permissions: [draft.access], rate_limit: Number(draft.rate_limit) || 100 };
    if (!(await act(async () => setFresh((await api.post('/api-keys', body)).data.data), 'The key was not created'))) return;
    setDraft(null);
    await load();
  };

  const change = async (request: () => Promise<unknown>, failed: string, done?: string) => {
    if (await act(request, failed, done)) await load();
  };

  const menu = (k: APIKey) => {
    const remove = { name: 'Delete', danger: true, run: () => setQuestion({
      title: `Delete ${k.name}?`, description: 'Anything that still uses this key will stop working straight away.', action: 'Delete key',
      run: () => change(() => api.delete(`/api-keys/${k.id}`), 'The key was not deleted', 'Key deleted'),
    }) };
    if (k.revoked_at) return [remove];
    return [
      { name: k.is_active ? 'Turn off' : 'Turn on', run: () => void change(() => api.put(`/api-keys/${k.id}`, { is_active: !k.is_active }), 'The key was not changed', k.is_active ? 'Key turned off' : 'Key turned on') },
      { name: 'Replace', run: () => setQuestion({
        title: `Replace ${k.name}?`, description: 'You get a new key, and the old one stops working straight away.', action: 'Replace key',
        run: () => change(async () => setFresh((await api.post(`/api-keys/${k.id}/rotate`)).data.data), 'The key was not replaced'),
      }) },
      remove,
    ];
  };

  return (
    <>
      <PageHeader title="API keys" description="A key lets your own server send email through LeapMailr.">
        <Button onClick={() => setDraft(blank)}><Plus aria-hidden />New key</Button>
      </PageHeader>

      {!keys ? <Loading label="Loading API keys" /> : keys.length === 0 ? <Empty title="No keys yet">Create one when you are ready to send from your code.</Empty> : (
        <ul className={rows}>
          {keys.map((k) => (
            <li key={k.id} className="flex items-center gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{k.name}{k.revoked_at ? <span className="ml-2 font-normal text-destructive">Revoked</span> : !k.is_active && <span className="ml-2 font-normal text-muted-foreground">Turned off</span>}</p>
                <p className="text-[15px] text-muted-foreground">
                  {k.permissions?.includes('full') ? 'Full access' : 'Can only send'}, up to {k.rate_limit.toLocaleString()} requests a minute. {k.last_used_at ? `Used ${k.usage_count.toLocaleString()} times, last on ${date(k.last_used_at)}` : 'Never used'}
                </p>
              </div>
              <RowMenu label={`More for ${k.name}`} items={menu(k)} />
            </li>
          ))}
        </ul>
      )}

      <section className="mt-10">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Send from your code</h2>
            <p className="text-muted-foreground">Keep the key on your server. For a form on a website, use Forms instead. The <Link href="/docs" className="rounded font-medium text-primary hover:underline">documentation</Link> has the rest.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => copy(example, 'Example')}>Copy</Button>
        </div>
        <pre className="overflow-x-auto rounded-xl border bg-card p-4 text-sm leading-relaxed">{example}</pre>
      </section>

      {draft && (
        <Modal title="New API key" onClose={() => setDraft(null)}>
          <form onSubmit={create} className="space-y-4">
            <TextField label="Name" required placeholder="Shop backend" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <SelectField label="Access" value={draft.access} onChange={(e) => setDraft({ ...draft, access: e.target.value })}>
              <option value="send">Send email only</option>
              <option value="full">Everything except account security</option>
            </SelectField>
            <TextField label="Requests per minute" type="number" min={1} value={draft.rate_limit} onChange={(e) => setDraft({ ...draft, rate_limit: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button type="submit">Create key</Button>
            </div>
          </form>
        </Modal>
      )}
      {fresh && (
        <Modal title="Copy your key now" description="This is the only time it is shown. If you lose it, replace the key to get a new one." onClose={() => setFresh(null)}>
          <code className="block break-all rounded-lg bg-muted p-4 text-sm">{fresh.private_key}</code>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setFresh(null)}>Done</Button>
            <Button onClick={() => copy(fresh.private_key ?? '', 'Key')}>Copy key</Button>
          </div>
        </Modal>
      )}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
