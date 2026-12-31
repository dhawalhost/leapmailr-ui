'use client';

import { useCallback, useEffect, useState } from 'react';
import { EmailStatus, shortTime } from '@/components/email-status';
import { AreaField } from '@/components/field';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { inboxAPI } from '@/lib/api';

interface Reply {
  id: string;
  from_visitor: boolean;
  email: string;
  body: string;
  attachments: number;
  email_status: string;
  email_error: string;
  created_at: string;
}

// An unfinished reply survives a look at another message.
const drafts = new Map<string, string>();
const moving = ['queued', 'sending', 'retrying'];

/** The emails after a form message, and a box to write the next one. */
export function Conversation({ id, name, email, owner, version, onReplied }: {
  id: string;
  name: string;
  email: string;
  /** Gets the answers when the server can't receive email. */
  owner: string;
  /** Changes when a new answer comes in. */
  version: string;
  onReplied: () => unknown;
}) {
  const act = useAction();
  const [replies, setReplies] = useState<Reply[]>([]);
  const [answersHere, setAnswersHere] = useState(true);
  const [text, setText] = useState(drafts.get(id) ?? '');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    const { data } = await inboxAPI.replies(id);
    setReplies(data.replies);
    setAnswersHere(data.answers_in_inbox);
  }, [id]);

  useEffect(() => {
    void act(load, 'The replies could not be loaded');
  }, [act, load, version]);

  // Until the last reply has gone out.
  const waiting = replies.some((r) => !r.from_visitor && moving.includes(r.email_status));
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => void load().catch(() => undefined), 3000);
    return () => clearInterval(timer);
  }, [waiting, load]);

  const write = (value: string) => {
    drafts.set(id, value);
    setText(value);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const ok = await act(() => inboxAPI.reply(id, text), 'The reply was not sent');
    setSending(false);
    if (!ok) return;
    write('');
    drafts.delete(id);
    await act(load, 'The replies could not be loaded');
    await onReplied();
  };

  return (
    <>
      {replies.length > 0 && (
        <ol aria-label="Conversation" className="divide-y border-t">
          {replies.map((r) => (
            <li key={r.id} className={`p-5 ${r.from_visitor ? '' : 'bg-muted/50'}`}>
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-semibold">{r.from_visitor ? name : 'You'}</span>
                {r.from_visitor && r.email.toLowerCase() !== email.toLowerCase() && <span className="break-all text-[15px] text-muted-foreground">from {r.email}</span>}
                <span className="font-narrow text-sm text-muted-foreground">{shortTime(r.created_at)}</span>
                {!r.from_visitor && r.email_status && <EmailStatus status={r.email_status} />}
              </p>
              <p className="mt-1.5 max-w-[70ch] whitespace-pre-wrap break-words leading-relaxed">{r.body}</p>
              {r.email_error && <p className="mt-1.5 break-words text-[15px] text-destructive">{r.email_error}</p>}
              {r.attachments > 0 && <p className="mt-1.5 text-[15px] text-muted-foreground">{r.attachments === 1 ? 'A file was' : `${r.attachments} files were`} attached and not kept.</p>}
            </li>
          ))}
        </ol>
      )}
      {email ? (
        <form onSubmit={send} className="border-t p-5">
          <AreaField label={`Reply to ${name}`} rows={4} maxLength={20000} required value={text} onChange={(e) => write(e.target.value)}
            hint={answersHere ? `Goes to ${email}. Their answer shows up here.` : `Goes to ${email}. Their answer goes to ${owner}.`} />
          <div className="mt-3 flex justify-end"><Button type="submit" disabled={sending || !text.trim()}>{sending ? 'Sending' : 'Send reply'}</Button></div>
        </form>
      ) : <p className="border-t px-5 py-4 text-[15px] text-muted-foreground">You can’t reply, because this person left no email address.</p>}
    </>
  );
}
