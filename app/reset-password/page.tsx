'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AccountPage, readToken } from '@/components/account-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authAPI, getAPIErrorMessage } from '@/lib/api';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await authAPI.resetPassword(readToken(), password);
      setDone(true);
    } catch (err) {
      setError(getAPIErrorMessage(err, 'Something went wrong. Please try again.'));
    }
  };

  if (done) {
    return (
      <AccountPage title="Password changed">
        <p className="mb-6 text-muted-foreground">You were signed out everywhere. Sign in with your new password.</p>
        <Button asChild className="w-full"><Link href="/login">Sign in</Link></Button>
      </AccountPage>
    );
  }
  return (
    <AccountPage title="Choose a new password">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor="password">New password</Label>
          <Input id="password" type="password" autoComplete="new-password" required minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} />
          <p className="mt-1 text-xs text-muted-foreground">At least 12 characters, with upper and lower case letters, a number and a symbol.</p>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full">Change password</Button>
      </form>
    </AccountPage>
  );
}
