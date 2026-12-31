'use client';

import { useCallback, useEffect, useState } from 'react';
import { shortTime } from '@/components/email-status';
import { AreaField, SelectField, TextField } from '@/components/field';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Empty, Loading, PageHeader, Pager, rows, SearchBox, Segmented } from '@/components/page';
import { RowMenu } from '@/components/row-menu';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useDebounced } from '@/hooks/use-debounced';
import { accountsAPI } from '@/lib/api';

const PAGE = 25;

interface Account {
  id: string;
  email: string;
  name: string;
  verified: boolean;
  created_at: string;
  paused_at: string | null;
  paused_reason: string;
  daily_limit: number | null;
  limit: number;
  sent: number;
  bounced: number;
  complained: number;
}

const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** For the people who run this server. The API refuses everyone else. */
export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [text, setText] = useState('');
  const [view, setView] = useState('all');
  const [pausing, setPausing] = useState<Account | null>(null);
  const [limiting, setLimiting] = useState<Account | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const search = useDebounced(text.trim());
  const act = useAction();

  const load = useCallback(async () => {
    const ok = await act(async () => {
      const { data } = await accountsAPI.list({ search: search || undefined, view: view === 'paused' ? view : undefined, limit: PAGE, offset });
      setAccounts(data.accounts);
      setTotal(data.total);
    }, 'Accounts could not be loaded');
    if (!ok) setAccounts((a) => a ?? []);
    setFailed(!ok);
  }, [act, offset, search, view]);

  useEffect(() => {
    void load();
  }, [load]);

  const resume = (a: Account) => setQuestion({
    title: `Let ${a.email} send again?`,
    description: 'Emails that were waiting go out now. Those that are more than a day late are cancelled.',
    action: 'Resume sending',
    safe: true,
    run: async () => {
      if (await act(() => accountsAPI.resume(a.id), 'Sending was not resumed', 'Sending resumed')) await load();
    },
  });

  return (
    <>
      <PageHeader title="Accounts" description="Everyone with an account on this server. You see counts, never what they write." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchBox label="Search accounts" placeholder="Name or email" value={text} onChange={(v) => { setText(v); setOffset(0); }} />
        <Segmented label="Show" value={view} options={[{ value: 'all', label: 'All' }, { value: 'paused', label: 'Paused' }]} onChange={(v) => { setView(v); setOffset(0); }} />
      </div>

      {!accounts ? <Loading label="Loading accounts" /> : accounts.length === 0 ? (
        <Empty title={failed ? 'Accounts could not be loaded' : view === 'paused' && !search ? 'No account is paused' : 'No accounts match'} />
      ) : (
        <ul className={rows}>
          {accounts.map((a) => (
            <li key={a.id} className="flex items-start gap-4 px-4 py-3">
              <div className="min-w-0 flex-1 gap-x-6 md:grid md:grid-cols-[1.5fr_1.3fr_1fr]">
                <div className="min-w-0">
                  <p className="truncate font-medium">{a.email}</p>
                  <p className="truncate text-[15px] text-muted-foreground">{a.name}, joined {shortTime(a.created_at)}{!a.verified && ', address not verified'}</p>
                </div>
                <div className="text-[15px] tabular-nums">
                  <p>{count(a.sent, 'email')} in 7 days</p>
                  {a.bounced + a.complained > 0 && <p className="text-muted-foreground">{count(a.bounced, 'bounce')}, {count(a.complained, 'spam report')}</p>}
                </div>
                <p className="text-[15px] tabular-nums text-muted-foreground">{a.limit ? `${a.limit.toLocaleString()} a day` : 'No limit'}{a.daily_limit !== null && ', set by you'}</p>
                {a.paused_at && <p className="mt-1 text-[15px] text-destructive md:col-span-3">Paused {shortTime(a.paused_at)}. {a.paused_reason}</p>}
              </div>
              <RowMenu label={`More for ${a.email}`} items={[
                { name: 'Change limit', run: () => setLimiting(a) },
                a.paused_at ? { name: 'Resume sending', run: () => resume(a) } : { name: 'Pause sending', danger: true, run: () => setPausing(a) },
              ]} />
            </li>
          ))}
        </ul>
      )}
      <Pager offset={offset} size={PAGE} total={total} onChange={setOffset} />

      {pausing && <PauseForm account={pausing} onClose={() => setPausing(null)} onSaved={load} />}
      {limiting && <LimitForm account={limiting} onClose={() => setLimiting(null)} onSaved={load} />}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}

interface FormProps { account: Account; onClose: () => void; onSaved: () => unknown }

function PauseForm({ account, onClose, onSaved }: FormProps) {
  const [reason, setReason] = useState('');
  const act = useAction();
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!await act(() => accountsAPI.pause(account.id, reason), 'Sending was not paused', 'Sending paused')) return;
    onClose();
    await onSaved();
  };
  return (
    <Modal title="Pause sending" description={`${account.email} can still sign in, but nothing is sent until you resume it.`} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <AreaField label="Reason" hint="The customer sees this." required maxLength={300} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="destructive">Pause sending</Button>
        </div>
      </form>
    </Modal>
  );
}

function LimitForm({ account, onClose, onSaved }: FormProps) {
  const [kind, setKind] = useState(account.daily_limit === null ? 'usual' : account.daily_limit === 0 ? 'none' : 'own');
  const [limit, setLimit] = useState(String(account.daily_limit || account.limit || 1000));
  const act = useAction();
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = kind === 'usual' ? null : kind === 'none' ? 0 : Number(limit);
    if (!await act(() => accountsAPI.setLimit(account.id, value), 'The limit was not changed', 'Limit changed')) return;
    onClose();
    await onSaved();
  };
  return (
    <Modal title="Change limit" description={`How many emails ${account.email} can send in 24 hours.`} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <SelectField label="Limit" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="usual">Usual, grows with good sending</option>
          <option value="own">A fixed number</option>
          <option value="none">No limit</option>
        </SelectField>
        {kind === 'own' && <TextField label="Emails in 24 hours" type="number" min={1} max={10000000} required value={limit} onChange={(e) => setLimit(e.target.value)} />}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save limit</Button>
        </div>
      </form>
    </Modal>
  );
}
