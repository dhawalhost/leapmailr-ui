'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AccountPage, FormError } from '@/components/account-page';
import { TextField } from '@/components/field';
import { Loading } from '@/components/page';
import { Button } from '@/components/ui/button';
import { getAPIErrorMessage, googleAPI, refreshSession, saveSession } from '@/lib/api';
import { googleProblems } from '@/lib/google';

/** Where the server sends people after Google's page. */
function GoogleReturn() {
  const router = useRouter();
  const params = useSearchParams();
  const done = params.get('done');
  const [problem, setProblem] = useState(params.get('error') ? googleProblems[params.get('error')!] ?? googleProblems.failed : '');
  const [ticket, setTicket] = useState('');
  const [code, setCode] = useState('');
  const [backup, setBackup] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // The ticket is in the URL fragment, which is never sent to a server.
    const found = new URLSearchParams(window.location.hash.slice(1)).get('code');
    if (found) {
      window.history.replaceState(null, '', window.location.pathname);
      setTicket(found);
    } else if (done) {
      refreshSession().then(() => router.replace('/dashboard')).catch(() => setProblem(googleProblems.failed));
    }
  }, [done, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      saveSession((await googleAPI.finish({ ticket, code, backup })).data.data);
      router.replace('/dashboard');
    } catch (err) {
      setError(getAPIErrorMessage(err, 'That code did not work.'));
      setBusy(false);
    }
  };

  if (problem) {
    return (
      <AccountPage title="You are not signed in" description={problem}>
        <Button asChild className="w-full"><Link href="/login">Back to sign in</Link></Button>
      </AccountPage>
    );
  }
  if (!ticket) return <Loading label="Signing you in" />;
  return (
    <AccountPage title="Enter your code" description={backup ? 'Use one of the backup codes you saved.' : 'Open your authenticator app and type the 6 digits it shows.'}>
      <form onSubmit={submit} className="space-y-4">
        <TextField key={String(backup)} autoFocus required label={backup ? 'Backup code' : 'Code'} inputMode={backup ? 'text' : 'numeric'} autoComplete="one-time-code" maxLength={backup ? 24 : 6} value={code} onChange={(e) => setCode(e.target.value.trim())} />
        <FormError>{error}</FormError>
        <Button type="submit" className="w-full" disabled={busy}>Sign in</Button>
      </form>
      <div className="mt-6 flex justify-between text-[15px]">
        <button type="button" className="rounded font-medium text-primary hover:underline" onClick={() => { setBackup(!backup); setCode(''); setError(''); }}>{backup ? 'Use your app' : 'Use a backup code'}</button>
        <Link href="/login" className="rounded text-muted-foreground hover:text-foreground">Start again</Link>
      </div>
    </AccountPage>
  );
}

export default function GoogleReturnPage() {
  return <Suspense fallback={<Loading label="Signing you in" />}><GoogleReturn /></Suspense>;
}
