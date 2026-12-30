'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { TextField } from '@/components/field';
import { DeleteAccount } from '@/components/delete-account';
import { GoogleNotice } from '@/components/google-notice';
import { Modal } from '@/components/modal';
import { Loading, PageHeader } from '@/components/page';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useCopy } from '@/hooks/use-copy';
import { authAPI, endSession, googleAPI, mfaAPI } from '@/lib/api';
import type { MFASetupResponse, MFAStatus } from '@/types/mfa';

const codeInput = { inputMode: 'numeric', autoComplete: 'one-time-code', maxLength: 6, pattern: '[0-9]{6}', required: true, placeholder: '000000' } as const;

function BackupCodes({ codes }: { codes: string[] }) {
  const copy = useCopy();
  const download = () => {
    const url = URL.createObjectURL(new Blob([`LeapMailr backup codes. Each one works once.\n\n${codes.join('\n')}\n`], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'leapmailr-backup-codes.txt';
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div>
      <h3 className="font-semibold">Save your backup codes</h3>
      <p className="mt-1 text-muted-foreground">Each one signs you in once if you lose your phone. They are not shown again.</p>
      <ul className="mt-3 grid gap-x-6 gap-y-1 rounded-lg bg-muted p-4 font-mono text-sm sm:grid-cols-2">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
      <div className="mt-3 flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => copy(codes.join('\n'), 'Backup codes')}>Copy</Button>
        <Button type="button" variant="outline" size="sm" onClick={download}>Download</Button>
      </div>
    </div>
  );
}

export default function SecurityPage() {
  const router = useRouter();
  const act = useAction();
  const copy = useCopy();
  const [status, setStatus] = useState<MFAStatus | null>(null);
  const [google, setGoogle] = useState<{ enabled: boolean; linked: boolean } | null>(null);
  const [step, setStep] = useState<'setup' | 'disable' | 'codes' | null>(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState<MFASetupResponse | null>(null);
  const [codes, setCodes] = useState<string[]>([]);
  const [change, setChange] = useState({ current: '', next: '' });
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => act(async () => {
    const [mfa, linked] = await Promise.all([mfaAPI.getStatus(), googleAPI.status()]);
    setStatus(mfa.data);
    setGoogle(linked.data);
  }, 'Your sign-in settings could not be loaded'), [act]);
  useEffect(() => {
    void load();
  }, [load]);

  const close = () => {
    setStep(null);
    setSetup(null);
    setCodes([]);
    setPassword('');
    setCode('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'setup' && !setup) {
      if (await act(async () => setSetup((await mfaAPI.setup({ password })).data), 'Setup did not start')) setPassword('');
    } else if (step === 'setup') {
      if (await act(() => mfaAPI.verifySetup({ code }), 'That code did not work', 'Two-step sign-in is on')) {
        close();
        await load();
      }
    } else if (step === 'disable') {
      if (await act(() => mfaAPI.disable({ password, code }), 'Two-step sign-in is still on', 'Two-step sign-in is off')) {
        close();
        await load();
      }
    } else if (await act(async () => setCodes((await mfaAPI.regenerateBackupCodes({ password, code })).data.backup_codes), 'New codes were not created')) {
      await load();
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (await act(() => authAPI.changePassword(change.current, change.next), 'The password was not changed', 'Password changed. Sign in again.')) {
      endSession();
      router.push('/login');
    }
    setBusy(false);
  };

  const passwordField = <TextField label="Your password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />;
  const codeField = <TextField label="Code from your authenticator app" {...codeInput} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />;

  if (!status) return <Loading label="Loading sign-in settings" />;

  return (
    <>
      <GoogleNotice done="Google is linked. You can sign in with it from now on." />
      <PageHeader title="Password and sign-in" />
      <div className="max-w-xl space-y-10">
        <section>
          <h2 className="text-lg font-semibold">Two-step sign-in is {status.enabled ? 'on' : 'off'}</h2>
          <p className="mt-1 text-muted-foreground">
            {status.enabled
              ? `You sign in with your password and a code from your phone. ${status.backup_codes_count ?? 0} backup codes left.`
              : 'With it on, a stolen password is not enough to get in. You also need a code from an app on your phone.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {status.enabled ? (
              <>
                <Button variant="outline" onClick={() => setStep('codes')}>New backup codes</Button>
                <Button variant="outline" className="text-destructive" onClick={() => setStep('disable')}>Turn off</Button>
              </>
            ) : <Button onClick={() => setStep('setup')}>Turn on</Button>}
          </div>
        </section>

        {google && (google.enabled || google.linked) && (
          <section className="border-t pt-8">
            <h2 className="text-lg font-semibold">Sign in with Google is {google.linked ? 'on' : 'off'}</h2>
            <p className="mt-1 text-muted-foreground">{google.linked ? 'You can sign in with your Google account or your password.' : 'Link your Google account to sign in without typing your password.'}</p>
            <div className="mt-4">
              {google.linked
                ? <Button variant="outline" onClick={async () => { if (await act(() => googleAPI.unlink(), 'Google is still linked', 'Google is no longer linked')) await load(); }}>Unlink Google</Button>
                : <Button variant="outline" onClick={() => act(async () => window.location.assign((await googleAPI.link()).data.url), 'Google could not be opened')}>Link Google</Button>}
            </div>
          </section>
        )}

        <section className="border-t pt-8">
          <h2 className="text-lg font-semibold">Change password</h2>
          <p className="mt-1 text-muted-foreground">You&apos;ll be signed out on every device.{google?.linked && ' If you signed up with Google and never set a password, sign out and use “Forgot password” to create one.'}</p>
          <form onSubmit={changePassword} className="mt-4 space-y-4">
            <TextField label="Current password" type="password" autoComplete="current-password" required value={change.current} onChange={(e) => setChange({ ...change, current: e.target.value })} />
            <TextField label="New password" type="password" autoComplete="new-password" required minLength={12} hint="At least 12 characters, with upper and lower case letters, a number and a symbol." value={change.next} onChange={(e) => setChange({ ...change, next: e.target.value })} />
            <Button type="submit" disabled={busy}>Change password</Button>
          </form>
        </section>

        <DeleteAccount mfa={status.enabled} google={Boolean(google?.enabled && google.linked)} />
      </div>

      {step && (
        <Modal
          title={{ setup: 'Turn on two-step sign-in', disable: 'Turn off two-step sign-in', codes: 'New backup codes' }[step]}
          description={step === 'disable' ? 'After this, your password alone is enough to sign in.' : step === 'codes' && codes.length === 0 ? 'Your old codes stop working.' : undefined}
          onClose={close}
        >
          {codes.length > 0 ? (
            <>
              <BackupCodes codes={codes} />
              <div className="mt-6 flex justify-end"><Button onClick={close}>Done</Button></div>
            </>
          ) : (
            <form onSubmit={submit} className="space-y-6">
              {step === 'setup' && setup ? (
                <>
                  <div>
                    <h3 className="font-semibold">Scan this with your authenticator app</h3>
                    <Image src={setup.qr_code_data_url} alt="QR code" width={192} height={192} unoptimized className="mt-3 rounded-lg bg-white p-2" />
                    <button type="button" onClick={() => copy(setup.secret, 'Setup key')} className="mt-2 rounded text-[15px] font-medium text-primary hover:underline">Can&apos;t scan? Copy the setup key</button>
                  </div>
                  <BackupCodes codes={setup.backup_codes} />
                  {codeField}
                </>
              ) : (
                <div className="space-y-4">{passwordField}{step !== 'setup' && codeField}</div>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={close}>Cancel</Button>
                <Button type="submit" variant={step === 'disable' ? 'destructive' : 'default'}>{step === 'disable' ? 'Turn off' : step === 'codes' ? 'Create new codes' : setup ? 'Turn on' : 'Continue'}</Button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
