'use client';

import { useState } from 'react';
import { authAPI, getAPIErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

export function VerifyEmailBanner() {
  const user = useAuthStore((state) => state.user);
  const [message, setMessage] = useState('');
  if (!user || user.email_verified !== false) return null;

  const resend = async () => {
    try {
      await authAPI.resendVerification();
      setMessage('Sent. Check your inbox.');
    } catch (error) {
      setMessage(getAPIErrorMessage(error, 'The email could not be sent.'));
    }
  };

  return (
    <div role="status" className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-border/70 bg-card px-4 py-3 text-sm">
      <span>Please verify {user.email}.</span>
      {message ? <span className="text-muted-foreground">{message}</span> : (
        <button type="button" onClick={resend} className="font-medium text-primary hover:underline">Send the link again</button>
      )}
    </div>
  );
}
