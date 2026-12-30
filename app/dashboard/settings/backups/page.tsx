'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { GoogleNotice } from '@/components/google-notice';
import { Confirm, type Question } from '@/components/modal';
import { Empty, Loading, PageHeader, rows } from '@/components/page';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useToast } from '@/hooks/use-toast';
import { backupAPI } from '@/lib/api';

interface Status {
  enabled: boolean;
  unreachable?: boolean;
  connection: { email: string; next_run_at: string | null; last_backup_at: string | null; last_error: string } | null;
  files: { id: string; name: string; createdTime: string; size: string }[];
}

type Restored = Record<'projects' | 'providers' | 'captchas' | 'templates' | 'forms' | 'auto_replies' | 'need_login', number>;

const names: [keyof Restored, string, string][] = [
  ['projects', 'project', 'projects'], ['providers', 'provider', 'providers'], ['templates', 'template', 'templates'],
  ['forms', 'form', 'forms'], ['auto_replies', 'auto-reply', 'auto-replies'], ['captchas', 'CAPTCHA', 'CAPTCHAs'],
];

const when = (value: string) => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function BackupsPage() {
  const act = useAction();
  const { toast } = useToast();
  const [status, setStatus] = useState<Status | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [busy, setBusy] = useState('');

  const load = useCallback(() => act(async () => setStatus((await backupAPI.status()).data), 'Your backups could not be loaded'), [act]);
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (name: string, request: () => Promise<unknown>, failed: string, done?: string) => {
    setBusy(name);
    await act(request, failed, done);
    setBusy('');
    await load();
  };

  const connect = async () => {
    setBusy('connect');
    if (!(await act(async () => window.location.assign((await backupAPI.connect()).data.url), 'Google could not be opened'))) setBusy('');
  };

  const restore = (file: Status['files'][number]) => setQuestion({
    title: `Restore the backup from ${when(file.createdTime)}?`,
    description: 'This brings back anything you have deleted since then. Items you still have stay exactly as they are now.',
    action: 'Restore',
    safe: true,
    run: () => run(file.id, async () => {
      const r: Restored = (await backupAPI.restore(file.id)).data.restored;
      const list = names.filter(([key]) => r[key] > 0).map(([key, one, many]) => `${r[key]} ${r[key] === 1 ? one : many}`);
      toast({
        title: list.length ? `Restored ${list.join(', ')}` : 'Nothing was missing',
        description: r.need_login > 0 ? `${r.need_login === 1 ? 'One provider needs' : `${r.need_login} providers need`} to be added again, because the login could not be read.` : undefined,
      });
    }, 'The backup was not restored'),
  });

  const disconnect = () => setQuestion({
    title: 'Stop backing up to Google Drive?',
    description: 'Backups already in your Drive stay there. You can connect again later to restore them, as long as you keep the folder.',
    action: 'Disconnect',
    run: () => run('disconnect', () => backupAPI.disconnect(), 'Google Drive is still connected', 'Google Drive disconnected'),
  });

  if (!status) return <Loading label="Loading backups" />;
  const { connection, files } = status;

  return (
    <>
      <GoogleNotice done="Google Drive is connected. The first backup is on its way." />
      <PageHeader title="Backups" description="Once a day, LeapMailr can save your projects, providers, templates, forms, auto-replies and CAPTCHA settings to a folder in your own Google Drive.">
        {connection && connection.next_run_at && <Button disabled={busy !== ''} onClick={() => run('now', () => backupAPI.run(), 'The backup was not saved', 'Backup saved to your Drive')}>{busy === 'now' ? 'Saving' : 'Back up now'}</Button>}
      </PageHeader>

      {!connection ? (
        <Empty title={status.enabled ? 'Backups are off' : 'Backups are not available'}>
          {status.enabled ? (
            <>
              <p>LeapMailr will only see the files it creates, not the rest of your Drive.</p>
              <Button onClick={connect} disabled={busy !== ''}>Connect Google Drive</Button>
            </>
          ) : 'This server is not set up to use Google Drive.'}
        </Empty>
      ) : (
        <>
          <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border bg-card p-4">
            <div className="min-w-0 flex-1 basis-64">
              <p className="truncate font-semibold">{connection.email}</p>
              <p className="text-[15px] text-muted-foreground">
                {connection.last_backup_at ? `Last saved ${when(connection.last_backup_at)}` : 'Not saved yet'}
                {connection.next_run_at && connection.last_backup_at && !connection.last_error && `, next ${when(connection.next_run_at)}`}
              </p>
              {connection.last_error && <p className="mt-1 text-[15px] text-destructive">{connection.last_error}</p>}
            </div>
            {!connection.next_run_at && <Button size="sm" onClick={connect} disabled={busy !== ''}>Connect again</Button>}
            <Button variant="outline" size="sm" onClick={disconnect} disabled={busy !== ''}>Disconnect</Button>
          </div>

          <h2 className="mb-3 text-lg font-semibold">Saved backups</h2>
          {files.length > 0 ? (
            <ul className={rows}>
              {files.map((f) => (
                <li key={f.id} className="flex items-center gap-4 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{when(f.createdTime)}</p>
                    <p className="text-[15px] text-muted-foreground">{Math.max(1, Math.round(Number(f.size) / 1024)).toLocaleString()} KB</p>
                  </div>
                  <Button variant="outline" size="sm" disabled={busy !== ''} onClick={() => restore(f)}>{busy === f.id ? 'Restoring' : 'Restore'}</Button>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted-foreground">{status.unreachable ? 'Google Drive did not answer, so the list can’t be shown right now.' : 'None yet. The first one appears within a few minutes.'}</p>}
        </>
      )}

      <div className="mt-8 max-w-[72ch] space-y-2 text-[15px] text-muted-foreground">
        <p>The 14 newest backups are kept. Contacts, inbox messages, sent emails and API keys are not included. You can export contacts and messages from their own pages.</p>
        <p>Provider logins are encrypted in the file, so they can only be restored into this account on this server.</p>
        <p><Link href="/privacy#google-user-data" className="underline hover:text-foreground">How LeapMailr uses Google data</Link></p>
      </div>
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
