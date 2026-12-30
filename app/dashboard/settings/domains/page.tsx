'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Alerts } from '@/components/alerts';
import { TextField } from '@/components/field';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Empty, Loading, PageHeader, rows } from '@/components/page';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useCopy } from '@/hooks/use-copy';
import { useToast } from '@/hooks/use-toast';
import { domainAPI } from '@/lib/api';
import { useAttention } from '@/lib/attention';

interface Domain {
  id: string;
  domain: string;
  verified_at: string | null;
  missing_since: string | null;
  checked_at: string | null;
  spf: boolean;
  dmarc: boolean;
  record_name: string;
  record_value: string;
}

export default function DomainsPage() {
  const act = useAction();
  const { toast } = useToast();
  const refreshAlerts = useAttention((s) => s.load);
  const [domains, setDomains] = useState<Domain[] | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [question, setQuestion] = useState<Question | null>(null);

  const load = useCallback(async () => {
    const ok = await act(async () => setDomains((await domainAPI.list()).data.domains ?? []), 'Your domains could not be loaded');
    if (!ok) setDomains((d) => d ?? []);
  }, [act]);
  useEffect(() => {
    void load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await act(() => domainAPI.add(draft ?? ''), 'The domain was not added'))) return;
    setDraft(null);
    await load();
  };

  const check = async (d: Domain) => {
    setBusy(d.id);
    await act(async () => {
      const found: Domain = (await domainAPI.check(d.id)).data.domain;
      setDomains((all) => (all ?? []).map((x) => (x.id === d.id ? found : x)));
      if (found.verified_at && !found.missing_since) toast({ title: `${d.domain} is verified` });
      else toast({ title: 'The record is not there yet', description: 'DNS changes usually show up within an hour. Check that the name and value match exactly.', variant: 'destructive' });
      await refreshAlerts();
    }, `${d.domain} was not checked`);
    setBusy('');
  };

  const remove = (d: Domain) => setQuestion({
    title: `Remove ${d.domain}?`,
    description: d.verified_at ? 'Emails from this domain stop, including scheduled ones. To use it again, you need to add a new DNS record.' : 'Its DNS record will no longer work. If a provider sends from this domain, it is added again with a new record.',
    action: 'Remove domain',
    run: async () => {
      if (await act(() => domainAPI.delete(d.id), 'The domain was not removed', `${d.domain} was removed`)) await Promise.all([load(), refreshAlerts()]);
    },
  });

  return (
    <>
      <PageHeader title="Domains" description="Show that a domain is yours before you send from it. This stops anyone else from using LeapMailr to send email in your name.">
        <Button onClick={() => setDraft('')}><Plus aria-hidden />Add domain</Button>
      </PageHeader>
      <Alerts kind="sender" />

      {!domains ? <Loading label="Loading domains" /> : domains.length === 0 ? (
        <Empty title="No domains yet"><p>If one of your providers needs a domain verified, it shows up here by itself.</p></Empty>
      ) : (
        <ul className={rows}>
          {domains.map((d) => {
            const working = d.verified_at && !d.missing_since;
            return (
              <li key={d.id} className="p-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="break-words font-semibold">{d.domain}</p>
                    <p className={`text-[15px] ${working ? 'text-primary' : d.missing_since ? 'text-destructive' : 'text-muted-foreground'}`}>
                      {working ? 'Verified, including its subdomains' : d.missing_since ? 'The DNS record is missing' : 'Not verified. Emails from it are refused.'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant={working ? 'outline' : 'default'} disabled={busy !== ''} onClick={() => check(d)}>{busy === d.id ? 'Checking' : working ? 'Check again' : 'Check the record'}</Button>
                    <Button size="sm" variant="outline" onClick={() => remove(d)}>Remove<span className="sr-only"> {d.domain}</span></Button>
                  </div>
                </div>
                {working ? <Advice domain={d} /> : <Record domain={d} />}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-6 max-w-[70ch] text-[15px] text-muted-foreground">
        SendGrid, Amazon SES, Postmark and Resend check your domain themselves, so you don&apos;t need a record here for them. Personal addresses, such as Gmail, don&apos;t need one either. They work with a provider that signs in to that company&apos;s own server with the same address.
      </p>

      {draft !== null && (
        <Modal title="Add a domain" onClose={() => setDraft(null)}>
          <form onSubmit={add} className="space-y-4">
            <TextField label="Domain" required autoFocus autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={320} placeholder="yourcompany.com" hint="The part after the @ in your sender address." value={draft} onChange={(e) => setDraft(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button type="submit">Add domain</Button>
            </div>
          </form>
        </Modal>
      )}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}

/** The DNS record to add, ready to copy. */
function Record({ domain }: { domain: Domain }) {
  const copy = useCopy();
  return (
    <div className="mt-4 rounded-lg bg-muted p-4">
      <p>Add this TXT record where you manage DNS for the domain, such as Cloudflare or GoDaddy. Then check it here.</p>
      <dl className="mt-3 space-y-3">
        {[['Name', domain.record_name], ['Value', domain.record_value]].map(([label, value]) => (
          <div key={label}>
            <dt className="mb-1 text-sm font-medium">{label}</dt>
            <dd className="flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded bg-card px-3 py-2 text-sm">{value}</code>
              <Button size="sm" variant="outline" onClick={() => copy(value, label)}>Copy<span className="sr-only"> {label.toLowerCase()} for {domain.domain}</span></Button>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[15px] text-muted-foreground">Some DNS services add your domain to the name by themselves. If yours does, leave that part out.</p>
    </div>
  );
}

/** What else helps a verified domain reach the inbox. Nothing here blocks sending. */
function Advice({ domain }: { domain: Domain }) {
  const missing = [!domain.spf && 'SPF', !domain.dmarc && 'DMARC'].filter(Boolean).join(' or ');
  return (
    <p className="mt-2 max-w-[70ch] text-[15px] text-muted-foreground">
      {missing ? `We found no ${missing} record. You can send, but more of your email may land in spam. ` : 'SPF and DMARC records are in place. '}
      Your email provider&apos;s own domain settings show the records it needs, including DKIM.
    </p>
  );
}
