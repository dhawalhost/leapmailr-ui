'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AccountPage, FormError } from '@/components/account-page';
import { TextField } from '@/components/field';
import { GoogleButton } from '@/components/google-button';
import { Button } from '@/components/ui/button';
import { authAPI, getAPIErrorMessage, saveSession } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState({ email: '', password: '' });
  const [second, setSecond] = useState<'code' | 'backup' | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = second === 'code' ? await authAPI.loginMFA({ ...login, code })
        : second === 'backup' ? await authAPI.loginBackupCode({ ...login, backup_code: code })
        : await authAPI.login(login);
      if (data.status === 'mfa_required' || data.mfa_enabled) {
        setSecond('code');
        setBusy(false);
        return;
      }
      saveSession(data.data);
      router.push('/dashboard');
    } catch (err) {
      setError(getAPIErrorMessage(err, second ? 'That code did not work.' : 'You could not be signed in. Please try again.'));
      setBusy(false);
    }
  };

  if (second) {
    const backup = second === 'backup';
    const go = (next: typeof second | null) => {
      setSecond(next);
      setCode('');
      setError('');
    };
    return (
      <AccountPage title="Enter your code" description={backup ? 'Use one of the backup codes you saved.' : 'Open your authenticator app and type the 6 digits it shows.'}>
        <form onSubmit={submit} className="space-y-4">
          <TextField
            key={second} autoFocus required label={backup ? 'Backup code' : 'Code'} value={code}
            inputMode={backup ? 'text' : 'numeric'} autoComplete="one-time-code" maxLength={backup ? 24 : 6}
            onChange={(e) => setCode(e.target.value.replace(/[^0-9a-zA-Z-]/g, ''))}
          />
          <FormError>{error}</FormError>
          <Button type="submit" className="w-full" disabled={busy}>Sign in</Button>
        </form>
        <div className="mt-6 flex justify-between text-[15px]">
          <button type="button" className="rounded font-medium text-primary hover:underline" onClick={() => go(backup ? 'code' : 'backup')}>{backup ? 'Use your app' : 'Use a backup code'}</button>
          <button type="button" className="rounded text-muted-foreground hover:text-foreground" onClick={() => go(null)}>Start again</button>
        </div>
      </AccountPage>
    );
  }

  return (
    <AccountPage title="Sign in">
      <form onSubmit={submit} className="space-y-4">
        <TextField label="Email" type="email" autoComplete="email" required value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} />
        <TextField label="Password" type="password" autoComplete="current-password" required value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} />
        <FormError>{error}</FormError>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</Button>
      </form>
      <GoogleButton />
      <div className="mt-6 flex justify-between text-[15px]">
        <Link href="/register" className="rounded font-medium text-primary hover:underline">Create an account</Link>
        <Link href="/forgot-password" className="rounded text-muted-foreground hover:text-foreground">Forgot password</Link>
      </div>
    </AccountPage>
  );
}
