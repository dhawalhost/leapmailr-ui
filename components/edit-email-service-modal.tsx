'use client';

import { useState } from 'react';
import { SelectField, TextField } from '@/components/field';
import { ConnectGmailButton } from '@/components/google-button';
import { Modal } from '@/components/modal';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useCopy } from '@/hooks/use-copy';
import { emailServiceAPI } from '@/lib/api';
import type { EmailService } from '@/types/email-service';

export function EditEmailServiceModal({ service, onClose, onSaved }: { service: EmailService; onClose: () => void; onSaved: () => unknown }) {
  const [draft, setDraft] = useState({
    name: service.name,
    from_email: service.from_email,
    from_name: service.from_name ?? '',
    reply_to_email: service.reply_to_email ?? '',
    failover_priority: String(service.failover_priority ?? 0),
    max_per_second: service.max_per_second ? String(service.max_per_second) : '',
  });
  const [saving, setSaving] = useState(false);
  const act = useAction();
  const copy = useCopy();
  const gmail = service.provider === 'gmail';
  const set = (key: keyof typeof draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setDraft({ ...draft, [key]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const ok = await act(() => emailServiceAPI.update(service.id, {
      ...draft,
      reply_to_email: draft.reply_to_email || undefined,
      failover_priority: Number(draft.failover_priority),
      max_per_second: Number(draft.max_per_second) || 0,
    }), `${service.name} was not saved`, 'Provider saved');
    setSaving(false);
    if (!ok) return;
    onClose();
    await onSaved();
  };

  return (
    <Modal title={`Edit ${service.name}`} description={gmail ? `Connected to ${service.config_preview?.account ?? 'Google'}.` : 'To change its login details, delete this provider and add it again.'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <TextField label="Name" required value={draft.name} onChange={set('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Sender address" type="email" required hint={gmail ? 'Another address only works if you added it in Gmail under “Send mail as”.' : undefined} value={draft.from_email} onChange={set('from_email')} />
          <TextField label="Sender name" value={draft.from_name} onChange={set('from_name')} />
        </div>
        <TextField label="Replies go to" type="email" placeholder={draft.from_email} value={draft.reply_to_email} onChange={set('reply_to_email')} />
        <div className="grid gap-4 sm:grid-cols-2">
          {!service.is_default && (
            <SelectField label="Use as a backup" value={draft.failover_priority} onChange={set('failover_priority')} hint="Tried when an earlier provider can't take an email.">
              <option value="0">No</option>
              <option value="1">First backup</option>
              <option value="2">Second backup</option>
              <option value="3">Third backup</option>
            </SelectField>
          )}
          <TextField label="Emails per second" type="number" min={1} max={1000} placeholder="10" value={draft.max_per_second} onChange={set('max_per_second')} hint="Keep this at or below your provider's limit." />
        </div>
        {gmail && service.status === 'error' && <ConnectGmailButton>Connect again</ConnectGmailButton>}
        {service.webhook_url && (
          <div className="border-t pt-4">
            <div className="flex items-end gap-2">
              <TextField className="min-w-0 flex-1" label="Webhook URL" readOnly value={service.webhook_url} onFocus={(e) => e.target.select()} inputClassName="font-mono text-sm" />
              <Button type="button" variant="outline" onClick={() => copy(service.webhook_url!, 'Webhook URL')}>Copy</Button>
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">Add this in your provider&apos;s settings to record deliveries, bounces and complaints. Anyone with this URL can report events, so keep it secret.</p>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>Save</Button>
        </div>
      </form>
    </Modal>
  );
}
