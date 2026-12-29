'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { EmailTable, type EmailRow } from '@/components/email-table';
import { Empty, Filter, Loading, PageHeader, Pager, SearchBox } from '@/components/page';
import { Button } from '@/components/ui/button';
import { useDebounced } from '@/hooks/use-debounced';
import { emailAPI, getAPIErrorMessage } from '@/lib/api';

const PAGE = 25;
const statuses = [
  ['', 'Any status'], ['delivered', 'Delivered'], ['sent', 'Sent'], ['queued', 'Queued'], ['scheduled', 'Scheduled'], ['retrying', 'Retrying'],
  ['unconfirmed', 'Unconfirmed'], ['failed', 'Failed'], ['bounced', 'Bounced'], ['canceled', 'Canceled'],
];

export default function EmailsPage() {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [offset, setOffset] = useState(0);
  const search = useDebounced(text.trim());
  const [emails, setEmails] = useState<EmailRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    emailAPI.history({ limit: PAGE, offset, search: search || undefined, status: status || undefined })
      .then((res) => {
        if (!current) return;
        setEmails(res.data.data ?? []);
        setTotal(res.data.total ?? 0);
        setError('');
      })
      .catch((err) => current && setError(getAPIErrorMessage(err, 'Your emails could not be loaded.')));
    return () => {
      current = false;
    };
  }, [offset, search, status]);

  const filtered = Boolean(search || status);

  return (
    <>
      <PageHeader title="Emails" />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox label="Search by recipient or subject" placeholder="Recipient or subject" value={text} onChange={(v) => { setText(v); setOffset(0); }} />
        <Filter label="Status" value={status} options={statuses} onChange={(v) => { setStatus(v); setOffset(0); }} />
      </div>

      {error ? <p role="alert" className="py-12 text-center text-destructive">{error}</p>
        : !emails ? <Loading label="Loading emails" />
        : emails.length > 0 ? <EmailTable emails={emails} />
        : filtered ? <Empty title="No emails match">Try another address, subject or status.</Empty>
        : (
          <Empty title="No emails yet">
            <p>Every email you send is listed here with the route it took.</p>
            <Button asChild><Link href="/dashboard/send">Send an email</Link></Button>
          </Empty>
        )}

      <Pager offset={offset} size={PAGE} total={total} onChange={setOffset} />
    </>
  );
}
