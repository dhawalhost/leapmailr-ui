'use client';

import { useEffect, useState } from 'react';
import { CircleAlert, Info } from 'lucide-react';
import { TextField } from '@/components/field';
import { Modal } from '@/components/modal';
import { Segmented } from '@/components/page';
import type { Problem } from '@/components/email/code-editor';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { templateAPI } from '@/lib/api';
import type { Finding } from '@/lib/email/checks';
import { useAuthStore } from '@/lib/store';
import type { Values } from '@/lib/template-variables';

export interface Output { subject: string; html_content: string; text_content: string }
export interface Filled { subject: string; html: string; text: string }

/** The draft, filled in by the server the way a real email is. */
export function usePreview(output: Output, data: Values) {
  const [filled, setFilled] = useState<Filled | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [offline, setOffline] = useState(false);
  const { subject, html_content, text_content } = output;
  const values = JSON.stringify(data);

  useEffect(() => {
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = (await templateAPI.preview({ subject, html_content, text_content, data: JSON.parse(values) }, stop.signal)).data;
        setProblem(res.problem ?? null);
        if (!res.problem) setFilled(res);
        setOffline(false);
      } catch {
        if (!stop.signal.aborted) setOffline(true);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [subject, html_content, text_content, values]);

  return { filled, problem, offline };
}

const parts: Record<string, string> = { subject: 'the subject', html: 'the HTML', text: 'the plain text' };
export const problemText = (p: Problem) => `${p.message}${p.line && p.part !== 'subject' ? `, in line ${p.line} of ${parts[p.part] ?? 'the email'}` : `, in ${parts[p.part] ?? 'the email'}`}`;

export function PreviewFrame({ filled, problem, offline }: ReturnType<typeof usePreview>) {
  const [width, setWidth] = useState<'phone' | 'desktop'>('desktop');
  const [version, setVersion] = useState<'html' | 'text'>('html');
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Segmented label="Version" value={version} onChange={setVersion} options={[{ value: 'html', label: 'Email' }, { value: 'text', label: 'Plain text' }]} />
        {version === 'html' && <div className="max-sm:hidden"><Segmented label="Screen" value={width} onChange={setWidth} options={[{ value: 'desktop', label: 'Computer' }, { value: 'phone', label: 'Phone' }]} /></div>}
      </div>
      {problem && <p role="alert" className="mb-3 rounded-lg bg-destructive/10 px-4 py-3 text-[15px] text-destructive">{problemText(problem)}. {filled ? 'Below is how it looked before.' : ''}</p>}
      {offline && <p role="alert" className="mb-3 rounded-lg bg-destructive/10 px-4 py-3 text-[15px] text-destructive">The preview could not be loaded. Check your connection.</p>}
      <div className={`mx-auto overflow-hidden rounded-xl border bg-card transition-[max-width] ${width === 'phone' && version === 'html' ? 'max-w-[375px]' : 'max-w-full'}`}>
        <p className="truncate border-b px-4 py-3 font-medium">{filled?.subject || 'No subject'}</p>
        {version === 'html'
          ? <iframe title="Email preview" sandbox="" srcDoc={filled?.html ?? ''} className="block h-[42rem] w-full bg-white" />
          : <pre className="h-[42rem] overflow-auto whitespace-pre-wrap break-words p-4 font-sans text-[15px]">{filled?.text}</pre>}
      </div>
    </div>
  );
}

export function Findings({ findings }: { findings: Finding[] }) {
  if (findings.length === 0) return <p className="text-[15px] text-muted-foreground">Links, pictures and size look fine.</p>;
  return (
    <ul className="space-y-2.5 text-[15px]">
      {findings.map((f) => (
        <li key={f.text} className="flex gap-2.5">
          {f.serious ? <CircleAlert className="mt-1 h-4 w-4 shrink-0 text-destructive" aria-label="Problem" /> : <Info className="mt-1 h-4 w-4 shrink-0 text-warning" aria-label="Tip" />}
          <span className="min-w-0 [overflow-wrap:anywhere]">{f.text}.</span>
        </li>
      ))}
    </ul>
  );
}

export function TestDialog({ output, data, projectID, onClose }: { output: Output; data: Values; projectID?: string; onClose: () => void }) {
  const act = useAction();
  const own = useAuthStore((state) => state.user?.email ?? '');
  const [to, setTo] = useState(own);
  const [sending, setSending] = useState(false);
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSending(true);
    const ok = await act(() => templateAPI.sendTest({ ...output, data, to_email: to.trim(), project_id: projectID }), 'The test was not sent', `Test on its way to ${to.trim()}`);
    setSending(false);
    if (ok) onClose();
  };
  return (
    <Modal title="Send a test" description="Sends what you have now, saved or not, with your sample values. It counts toward your sending limit." onClose={onClose}>
      <form onSubmit={send} className="space-y-4">
        <TextField label="To" type="email" required value={to} onChange={(e) => setTo(e.target.value)} />
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={sending}>{sending ? 'Sending' : 'Send test'}</Button></div>
      </form>
    </Modal>
  );
}
