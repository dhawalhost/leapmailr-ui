'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Alerts } from '@/components/alerts';
import { Conversation } from '@/components/conversation';
import { MessageFiles, type MessageFile } from '@/components/message-files';
import { EmailStatus, shortTime } from '@/components/email-status';
import { Confirm, type Question } from '@/components/modal';
import { Empty, Filter, Loading, PageHeader, Pager, SearchBox, Segmented } from '@/components/page';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useDebounced } from '@/hooks/use-debounced';
import { formAPI, inboxAPI } from '@/lib/api';
import { useAttention } from '@/lib/attention';

const PAGE = 25;
const views = [{ value: '', label: 'All' }, { value: 'unread', label: 'Unread' }, { value: 'spam', label: 'Spam' }];

interface Message {
  id: string;
  form_name: string;
  name: string;
  email: string;
  fields: Record<string, string | number | boolean>;
  sent_to: string;
  email_id: string | null;
  email_status: string;
  email_error: string;
  problem: string;
  read_at: string | null;
  spam_at: string | null;
  replied_at: string | null;
  answered_at: string | null;
  created_at: string;
  files?: MessageFile[];
  forwards?: { id: string; name: string; status: string; error: string }[];
}

const longText = ['message', 'comments', 'comment', 'question', 'enquiry', 'inquiry', 'details', 'body', 'text'];
const headline = ['name', 'from_name', 'full_name', 'email', 'from_email'];

/** The visitor's own words: a field with a usual name, or else the longest answer if it reads like a message. */
function bodyOf(fields: Message['fields']) {
  const key = Object.keys(fields).find((k) => longText.includes(k.toLowerCase()))
    ?? Object.keys(fields).filter((k) => !headline.includes(k.toLowerCase()) && String(fields[k]).length > 60).sort((a, b) => String(fields[b]).length - String(fields[a]).length)[0];
  return { key, text: key === undefined ? '' : String(fields[key]) };
}

const label = (key: string) => {
  const words = key.replace(/[_-]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
const answer = (value: string | number | boolean) => (value === true ? 'Yes' : value === false ? 'No' : String(value));
/** One line for the list. Forms without a message show their answers instead. */
const preview = (fields: Message['fields']) => bodyOf(fields).text
  || Object.entries(fields).filter(([k, v]) => v !== '' && !headline.includes(k.toLowerCase())).map(([k, v]) => `${label(k)}: ${answer(v)}`).join(', ');
const who = (m: Message) => m.name || m.email || 'Someone';

function Inbox() {
  const act = useAction();
  const { unread, load: refreshCounts } = useAttention();
  const [form, setForm] = useState(useSearchParams().get('form') ?? '');
  const [forms, setForms] = useState<{ id: string; name: string }[]>([]);
  const [view, setView] = useState('');
  const [text, setText] = useState('');
  const [offset, setOffset] = useState(0);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [total, setTotal] = useState(0);
  const [openID, setOpenID] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);
  const search = useDebounced(text.trim());

  const load = useCallback(async () => {
    const ok = await act(async () => {
      const { data } = await inboxAPI.list({ form_id: form || undefined, view: view || undefined, search: search || undefined, limit: PAGE, offset });
      setMessages(data.submissions ?? []);
      setTotal(data.total ?? 0);
    }, 'Your messages could not be loaded');
    if (!ok) setMessages((m) => m ?? []);
  }, [act, form, view, search, offset]);

  useEffect(() => {
    void load();
  }, [load]);
  // The menu looks for new messages every minute. Show them when it finds some.
  const known = useRef(unread);
  useEffect(() => {
    if (unread > known.current) void load();
    known.current = unread;
  }, [unread, load]);
  useEffect(() => {
    formAPI.list().then((res) => setForms(res.data.forms ?? [])).catch(() => undefined);
  }, []);

  const reset = () => {
    setOffset(0);
    setOpenID('');
  };
  const open = messages?.find((m) => m.id === openID);

  const select = async (m: Message) => {
    setOpenID(m.id);
    if (m.read_at) return;
    try {
      await inboxAPI.change([m.id], 'read');
      // Keep the row in place, even in the unread view.
      setMessages((list) => list?.map((x) => (x.id === m.id ? { ...x, read_at: new Date().toISOString() } : x)) ?? null);
      await refreshCounts();
    } catch {
      // It stays unread, which is harmless.
    }
  };

  const change = async (m: Message, action: string, done: string) => {
    if (!(await act(() => inboxAPI.change([m.id], action), 'The message was not changed', done))) return;
    setOpenID('');
    await Promise.all([load(), refreshCounts()]);
  };

  const remove = (m: Message) => setQuestion({
    title: `Delete the message from ${who(m)}?`,
    description: 'It is removed from your inbox for good. The copy that was emailed to you is not affected.',
    action: 'Delete message',
    run: () => change(m, 'delete', 'Message deleted'),
  });

  const resend = async (m: Message) => {
    if (!(await act(() => inboxAPI.resend(m.id), 'The message was not sent', `Sending it to ${m.sent_to}`))) return;
    setTimeout(() => void Promise.all([load(), refreshCounts()]), 2500);
    await load();
  };

  const forward = async (m: Message) => {
    if (!(await act(() => inboxAPI.forward(m.id), 'The message was not sent', 'Sending it again'))) return;
    setTimeout(() => void Promise.all([load(), refreshCounts()]), 2500);
    await load();
  };

  const download = () => act(async () => {
    const { data } = await inboxAPI.export({ form_id: form || undefined, view: view || undefined, search: search || undefined });
    const url = URL.createObjectURL(new Blob([data], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'messages.csv';
    link.click();
    URL.revokeObjectURL(url);
  }, 'The messages were not exported');

  const filtered = Boolean(form || view || search);

  return (
    <>
      <PageHeader title="Inbox" description="Every message people send through your forms is saved here, even if the email to you fails.">
        <Button variant="outline" onClick={download} disabled={total === 0}>Export</Button>
      </PageHeader>
      <Alerts kind="form" />
      <div className={`mb-4 flex-wrap items-center gap-2 ${open ? 'hidden lg:flex' : 'flex'}`}>
        <Segmented label="Show" value={view} options={views.map((v) => (v.value === 'unread' && unread > 0 ? { ...v, label: `Unread (${unread.toLocaleString()})` } : v))} onChange={(v) => { setView(v); reset(); }} />
        <SearchBox label="Search messages" placeholder="Name, email or words in a message" value={text} onChange={(v) => { setText(v); reset(); }} />
        {forms.length > 1 && <Filter label="Form" value={form} options={[['', 'All forms'], ...forms.map((f) => [f.id, f.name])]} onChange={(v) => { setForm(v); reset(); }} />}
      </div>

      {!messages ? <Loading label="Loading messages" /> : messages.length === 0 ? (
        filtered ? <Empty title={view === 'spam' ? 'No spam' : view === 'unread' ? 'Nothing unread' : 'No messages match'}>{view === 'spam' ? 'Messages you mark as spam are kept here for 30 days.' : view === 'unread' ? 'You have read everything.' : 'Try another word or form.'}</Empty> : (
          <Empty title="No messages yet">
            <p>{forms.length ? 'Messages show up here as soon as someone fills in one of your forms.' : 'Create a form and paste its HTML into your website. Messages will show up here.'}</p>
            <Button asChild><Link href="/dashboard/forms">{forms.length ? 'See your forms' : 'Create a form'}</Link></Button>
          </Empty>
        )
      ) : (
        <div className="lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div className={open ? 'hidden lg:block' : ''}>
            <ul className="divide-y overflow-hidden rounded-xl border bg-card">
              {messages.map((m) => {
                const failed = Boolean(m.problem) || m.email_status === 'failed' || m.email_status === 'bounced';
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      aria-current={m.id === openID ? 'true' : undefined}
                      onClick={() => select(m)}
                      className={`block w-full px-4 py-3 text-left transition-colors focus-visible:ring-inset focus-visible:ring-offset-0 ${m.id === openID ? 'bg-muted' : 'hover:bg-muted/60'}`}
                    >
                      <span className="flex items-baseline gap-3">
                        <span className={`min-w-0 flex-1 truncate ${m.read_at ? '' : 'font-semibold'}`}>
                          {!m.read_at && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-primary align-middle"><span className="sr-only">Unread</span></span>}
                          {who(m)}
                        </span>
                        <span className="shrink-0 font-narrow text-sm text-muted-foreground">{shortTime(m.answered_at ?? m.created_at)}</span>
                      </span>
                      <span className="block truncate text-[15px] text-muted-foreground">{preview(m.fields)}</span>
                      <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                        {m.form_name}
                        {m.files && m.files.length > 0 && <span>{m.files.length === 1 ? '1 file' : `${m.files.length} files`}</span>}
                        {m.answered_at && m.answered_at > (m.replied_at ?? '') ? <span className="text-foreground">Answered you</span> : m.replied_at && <span>You replied</span>}
                        {failed && <span className="text-destructive">Not emailed to you</span>}
                        {m.forwards?.filter((f) => f.status === 'failed').map((f) => <span key={f.id} className="text-destructive">Not sent to {f.name}</span>)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <Pager offset={offset} size={PAGE} total={total} onChange={(o) => { setOffset(o); setOpenID(''); }} />
          </div>

          {open ? <Reader key={open.id} message={open} onBack={() => setOpenID('')} onChange={change} onDelete={remove} onResend={resend} onForward={forward} onReplied={load} /> : (
            <p className="hidden rounded-xl border border-dashed border-input py-24 text-center text-muted-foreground lg:block">Choose a message to read it</p>
          )}
        </div>
      )}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}

function Reader({ message: m, onBack, onChange, onDelete, onResend, onForward, onReplied }: {
  message: Message;
  onBack: () => void;
  onChange: (m: Message, action: string, done: string) => void;
  onDelete: (m: Message) => void;
  onResend: (m: Message) => void;
  onForward: (m: Message) => void;
  onReplied: () => unknown;
}) {
  const body = bodyOf(m.fields);
  const rest = Object.entries(m.fields).filter(([k, v]) => k !== body.key && String(v) !== m.name && String(v) !== m.email && v !== '').sort(([a], [b]) => a.localeCompare(b));
  const reason = m.problem || (['failed', 'bounced'].includes(m.email_status) ? m.email_error || 'No reason given' : '');

  const forwards = m.forwards ?? [];

  return (
    <article aria-label={`Message from ${who(m)}`} className="lg:sticky lg:top-8">
      <Button variant="ghost" className="-ml-3 mb-2 lg:hidden" onClick={onBack}><ArrowLeft aria-hidden />All messages</Button>
      <div className="rounded-xl border bg-card">
        <header className="border-b p-5">
          <h2 className="break-words text-xl font-semibold">{who(m)}</h2>
          {m.name && m.email && <p className="break-all text-muted-foreground">{m.email}</p>}
          <p className="mt-1 text-[15px] text-muted-foreground">{m.form_name}, {new Date(m.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {m.spam_at ? <Button variant="outline" size="sm" onClick={() => onChange(m, 'not_spam', 'Moved back to your inbox')}>Not spam</Button> : (
              <>
                <Button variant="outline" size="sm" onClick={() => onChange(m, 'unread', 'Marked as unread')}>Mark unread</Button>
                <Button variant="outline" size="sm" onClick={() => onChange(m, 'spam', 'Moved to spam')}>Spam</Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={() => onDelete(m)}>Delete</Button>
          </div>
        </header>
        <div className="space-y-5 p-5">
          {body.text && <p className="max-w-[70ch] whitespace-pre-wrap break-words leading-relaxed">{body.text}</p>}
          {rest.length > 0 && (
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {rest.map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="text-sm text-muted-foreground">{label(k)}</dt>
                  <dd className="whitespace-pre-wrap break-words">{answer(v)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <MessageFiles message={m.id} files={m.files ?? []} />
        {!m.spam_at && <Conversation id={m.id} name={who(m)} email={m.email} owner={m.sent_to} version={m.answered_at ?? ''} onReplied={onReplied} />}
        <footer className="border-t px-5 py-4 text-[15px]">
          {reason ? (
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-medium text-destructive">This was not emailed to {m.sent_to}</p>
                <p className="break-words text-muted-foreground">{reason}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => onResend(m)}>Send it again</Button>
            </div>
          ) : (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-muted-foreground">Copy to {m.sent_to}</span>
              {m.email_status && <EmailStatus status={m.email_status} />}
              {m.email_id && m.email_status && <Link href={`/dashboard/emails/${m.email_id}`} className="rounded font-medium text-primary hover:underline">See its route</Link>}
            </p>
          )}
          {forwards.map((f) => (
            <div key={f.id} className="mt-2">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="break-words text-muted-foreground">Copy to {f.name}</span><EmailStatus status={f.status} /></p>
              {f.error && <p className="break-words text-muted-foreground">{f.error}</p>}
            </div>
          ))}
          {forwards.some((f) => f.status === 'failed') && <Button size="sm" variant="outline" className="mt-3" onClick={() => onForward(m)}>Send to {forwards.filter((f) => f.status === 'failed').map((f) => f.name).join(' and ')} again</Button>}
        </footer>
      </div>
    </article>
  );
}

export default function InboxPage() {
  return <Suspense fallback={<Loading label="Loading messages" />}><Inbox /></Suspense>;
}
