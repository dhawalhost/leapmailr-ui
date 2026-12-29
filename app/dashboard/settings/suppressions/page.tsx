'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { AreaField, SelectField } from '@/components/field';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Empty, Filter, Loading, PageHeader, Pager, rows, SearchBox } from '@/components/page';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useDebounced } from '@/hooks/use-debounced';
import { useToast } from '@/hooks/use-toast';
import { api } from '@/lib/api';

interface Suppression {
  id: string;
  email: string;
  reason: string;
  created_at: string;
}

const PAGE = 50;
const reasons = [['bounce', 'Address does not work'], ['complaint', 'Marked as spam'], ['unsubscribe', 'Unsubscribed'], ['manual', 'Added by you']];
const reasonName = Object.fromEntries(reasons);

export default function BlockedPage() {
  const act = useAction();
  const { toast } = useToast();
  const [list, setList] = useState<Suppression[] | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [draft, setDraft] = useState<{ emails: string; reason: string } | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const search = useDebounced(text.trim());

  const load = useCallback(async () => {
    const ok = await act(async () => {
      const { data } = await api.get('/suppressions', { params: { search: search || undefined, reason: reason || undefined, limit: PAGE, offset } });
      setList(data.suppressions ?? []);
      setTotal(data.total ?? 0);
    }, 'Blocked addresses could not be loaded');
    if (!ok) setList((l) => l ?? []);
  }, [act, offset, reason, search]);
  useEffect(() => {
    void load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const emails = draft.emails.split(/[\s,;]+/).filter(Boolean);
    const ok = await act(async () => {
      const { data } = await api.post('/suppressions/bulk', { emails, reason: draft.reason });
      toast({ title: `${data.added} of ${data.total} addresses blocked` });
    }, 'The addresses were not blocked');
    if (!ok) return;
    setDraft(null);
    await load();
  };

  const remove = (s: Suppression) => setQuestion({
    title: `Unblock ${s.email}?`,
    description: s.reason === 'unsubscribe' || s.reason === 'complaint' ? 'This person asked not to get your email. Only unblock them if they told you they want it again.' : 'LeapMailr will send to this address again.',
    action: 'Unblock',
    run: async () => {
      if (await act(() => api.delete(`/suppressions/${s.id}`), 'The address was not unblocked', 'Address unblocked')) await load();
    },
  });

  return (
    <>
      <PageHeader title="Blocked addresses" description="LeapMailr never sends to these. It adds an address when it doesn't exist, when someone unsubscribes, or when they mark your email as spam.">
        <Button onClick={() => setDraft({ emails: '', reason: 'manual' })}><Plus aria-hidden />Block addresses</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox label="Search addresses" placeholder="Email address" value={text} onChange={(v) => { setText(v); setOffset(0); }} />
        <Filter label="Reason" value={reason} options={[['', 'Any reason'], ...reasons]} onChange={(v) => { setReason(v); setOffset(0); }} />
      </div>
      {!list ? <Loading label="Loading addresses" /> : list.length === 0 ? (
        search || reason ? <Empty title="No addresses match">Try another address or reason.</Empty> : <Empty title="Nobody is blocked" />
      ) : (
        <ul className={rows}>
          {list.map((s) => (
            <li key={s.id} className="flex items-center gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.email}</p>
                <p className="text-[15px] text-muted-foreground">{reasonName[s.reason] ?? s.reason}, {new Date(s.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => remove(s)}>Unblock</Button>
            </li>
          ))}
        </ul>
      )}
      <Pager offset={offset} size={PAGE} total={total} onChange={setOffset} />
      <p className="mt-6 max-w-[70ch] text-[15px] text-muted-foreground">Providers often report bounces and spam complaints later. To record those too, open a provider, choose Edit, and add its webhook URL in the provider&apos;s own settings.</p>

      {draft && (
        <Modal title="Block addresses" onClose={() => setDraft(null)}>
          <form onSubmit={add} className="space-y-4">
            <AreaField label="Email addresses" required hint="One per line." value={draft.emails} onChange={(e) => setDraft({ ...draft, emails: e.target.value })} inputClassName="h-36" />
            <SelectField label="Reason" value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })}>
              {[...reasons].reverse().map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </SelectField>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button type="submit">Block</Button>
            </div>
          </form>
        </Modal>
      )}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
