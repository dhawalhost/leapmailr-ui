'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AccountPage } from '@/components/account-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authAPI, getAPIErrorMessage } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await authAPI.forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(getAPIErrorMessage(err, 'Something went wrong. Please try again.'));
    }
  };

  return (
    <AccountPage title="Reset your password">
      {sent ? (
        <p className="text-muted-foreground">If {email} has an account, a reset link is on its way. It works for one hour.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full">Send reset link</Button>
        </form>
      )}
      <Link href="/login" className="mt-6 block text-sm text-primary hover:underline">Back to sign in</Link>
    </AccountPage>
  );
}
