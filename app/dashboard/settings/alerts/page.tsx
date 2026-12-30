'use client';

import { CheckField } from '@/components/field';
import { Loading, PageHeader } from '@/components/page';
import { useAction } from '@/hooks/use-action';
import { alertAPI } from '@/lib/api';
import { useAttention } from '@/lib/attention';
import { useAuthStore } from '@/lib/store';

export default function AlertSettingsPage() {
  const { email, load } = useAttention();
  const address = useAuthStore((state) => state.user?.email);
  const act = useAction();

  const change = async (on: boolean) => {
    if (await act(() => alertAPI.setEmail(on), 'The setting was not saved', on ? 'Alert emails are on' : 'Alert emails are off')) await load();
  };

  return (
    <>
      <PageHeader title="Alerts" description="LeapMailr warns you when a provider stops accepting your emails, or a form message can't be emailed to you." />
      {email === null ? <Loading label="Loading alerts" /> : (
        <div className="rounded-xl border bg-card p-4">
          <CheckField label={`Email alerts to ${address}`} hint="At most one every six hours for each provider or form. Alerts always show in the dashboard." checked={email} onChange={(e) => change(e.target.checked)} />
        </div>
      )}
    </>
  );
}
