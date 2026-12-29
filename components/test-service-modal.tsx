'use client';

import { useState } from 'react';
import { TextField } from '@/components/field';
import { Modal } from '@/components/modal';
import { Button } from '@/components/ui/button';
import { emailServiceAPI, getAPIErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import type { EmailService } from '@/types/email-service';

export function TestServiceModal({ service, onClose }: { service: EmailService; onClose: () => void }) {
  const [email, setEmail] = useState(useAuthStore.getState().user?.email ?? '');
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  const test = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setResult(null);
    try {
      const { data } = await emailServiceAPI.test(service.id, { to_email: email });
      setResult(data.success ? { ok: true, text: `${service.name} accepted it. Check the inbox of ${email}.` } : { ok: false, text: data.error || `${service.name} did not accept it.` });
    } catch (error) {
      setResult({ ok: false, text: getAPIErrorMessage(error, 'The test could not be sent.') });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Modal title={`Test ${service.name}`} description="Sends a real email through this provider only, without backups." onClose={onClose}>
      <form onSubmit={test} className="space-y-4">
        <TextField label="Send it to" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {result && <p role="status" className={`break-words rounded-lg px-4 py-3 ${result.ok ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>{result.text}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Close</Button>
          <Button type="submit" disabled={testing}>{testing ? 'Sending' : 'Send test'}</Button>
        </div>
      </form>
    </Modal>
  );
}
