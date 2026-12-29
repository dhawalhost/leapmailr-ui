'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AccountPage, FormError } from '@/components/account-page';
import { TextField } from '@/components/field';
import { GoogleButton } from '@/components/google-button';
import { Button } from '@/components/ui/button';
import { authAPI, getAPIErrorMessage, saveSession } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const [draft, setDraft] = useState({ first_name: '', last_name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof draft) => (e: React.ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, [key]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await authAPI.register(draft);
      saveSession(data.data);
      router.push('/dashboard');
    } catch (err) {
      setError(getAPIErrorMessage(err, 'Your account could not be created. Please try again.'));
      setBusy(false);
    }
  };

  return (
    <AccountPage title="Create an account" description="You'll also need an email provider, such as Amazon SES, SendGrid or Gmail.">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <TextField label="First name" autoComplete="given-name" required value={draft.first_name} onChange={set('first_name')} />
          <TextField label="Last name" autoComplete="family-name" required value={draft.last_name} onChange={set('last_name')} />
        </div>
        <TextField label="Email" type="email" autoComplete="email" required value={draft.email} onChange={set('email')} />
        <TextField label="Password" type="password" autoComplete="new-password" required minLength={12} hint="At least 12 characters, with upper and lower case letters, a number and a symbol." value={draft.password} onChange={set('password')} />
        <FormError>{error}</FormError>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Creating account' : 'Create account'}</Button>
        <p className="text-sm text-muted-foreground">
          By creating an account you accept the <Link href="/terms" className="underline hover:text-foreground">terms</Link> and <Link href="/privacy" className="underline hover:text-foreground">privacy policy</Link>.
        </p>
      </form>
      <GoogleButton />
      <p className="mt-6 text-[15px] text-muted-foreground">Already have an account? <Link href="/login" className="rounded font-medium text-primary hover:underline">Sign in</Link></p>
    </AccountPage>
  );
}
