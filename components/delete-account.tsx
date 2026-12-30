'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckField, TextField } from '@/components/field';
import { Modal } from '@/components/modal';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { authAPI, endSession, googleAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

/** Deletes the account after the owner proves who they are with a password or Google. */
export function DeleteAccount({ mfa, google }: { mfa: boolean; google: boolean }) {
  const router = useRouter();
  const act = useAction();
  const address = useAuthStore((state) => state.user?.email);
  const [open, setOpen] = useState(false);
  const [ticket, setTicket] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);

  // Google sends people back here with a one-time confirmation in the address.
  useEffect(() => {
    const found = new URLSearchParams(window.location.hash.slice(1)).get('delete');
    if (!found) return;
    window.history.replaceState(null, '', window.location.pathname);
    queueMicrotask(() => {
      setTicket(found);
      setOpen(true);
    });
  }, []);

  const close = () => {
    setOpen(false);
    setTicket('');
    setPassword('');
    setCode('');
    setSure(false);
  };

  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await act(() => authAPI.deleteAccount({ ...(ticket ? { ticket } : { password }), code: code || undefined }), 'Your account was not deleted', 'Your account was deleted');
    setBusy(false);
    if (!ok) return;
    endSession();
    router.push('/login');
  };

  return (
    <section className="border-t pt-8">
      <h2 className="text-lg font-semibold">Delete account</h2>
      <p className="mt-1 text-muted-foreground">Deletes your LeapMailr account and everything in it. This can&apos;t be undone.</p>
      <div className="mt-4"><Button variant="outline" className="text-destructive" onClick={() => setOpen(true)}>Delete account</Button></div>

      {open && (
        <Modal title="Delete your account?" description={`Everything in ${address} is deleted straight away.`} onClose={close}>
          <form onSubmit={remove} className="space-y-5">
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Forms on your websites stop working, and scheduled emails are not sent.</li>
              <li>Your providers, templates, contacts, messages, reports and API keys are deleted.</li>
              <li>Backups in your own Google Drive stay there, but the provider logins in them won&apos;t work in a new account.</li>
            </ul>
            <p className="text-muted-foreground">
              Want to keep anything? Export your <Link href="/dashboard/contacts" className="rounded font-medium text-primary hover:underline">contacts</Link> and <Link href="/dashboard/inbox" className="rounded font-medium text-primary hover:underline">messages</Link> first.
            </p>
            {ticket ? <p className="rounded-lg bg-primary/10 px-4 py-3 text-primary">Confirmed with Google. This lasts 10 minutes.</p> : (
              <div>
                <TextField label="Your password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                {google && <button type="button" className="mt-2 rounded text-[15px] font-medium text-primary hover:underline" onClick={() => act(async () => window.location.assign((await googleAPI.confirm()).data.url), 'Google could not be opened')}>No password? Confirm with Google</button>}
              </div>
            )}
            {mfa && <TextField label="Code from your authenticator app" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />}
            <CheckField label="I understand that this can't be undone" required checked={sure} onChange={(e) => setSure(e.target.checked)} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={close}>Keep my account</Button>
              <Button type="submit" variant="destructive" disabled={busy || !sure}>{busy ? 'Deleting' : 'Delete my account'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
