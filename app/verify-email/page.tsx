'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AccountPage, readToken } from '@/components/account-page';
import { Button } from '@/components/ui/button';
import { authAPI, getAPIErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

// Asks for a click, because mail scanners open links on their own.
export default function VerifyEmailPage() {
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const verify = async () => {
    setError('');
    try {
      await authAPI.verifyEmail(readToken());
      const { user, setAuth } = useAuthStore.getState();
      if (user) setAuth({ ...user, email_verified: true });
      setDone(true);
    } catch (err) {
      setError(getAPIErrorMessage(err, 'Something went wrong. Please try again.'));
    }
  };

  return (
    <AccountPage title={done ? 'Email verified' : 'Verify your email'}>
      {done ? (
        <Button asChild className="w-full"><Link href="/dashboard">Go to the dashboard</Link></Button>
      ) : (
        <>
          <p className="mb-6 text-muted-foreground">Confirm that this address belongs to you.</p>
          {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
          <Button onClick={verify} className="w-full">Verify email</Button>
        </>
      )}
    </AccountPage>
  );
}
