'use client';

import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { SelectField, TextField } from '@/components/field';
import { Modal } from '@/components/modal';
import { ConnectGmailButton } from '@/components/google-button';
import { Loading, SearchBox } from '@/components/page';
import { ProviderLogo } from '@/components/provider-logo';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { emailServiceAPI, googleAPI } from '@/lib/api';
import { useProjectStore } from '@/lib/store';

interface Provider {
  id: string;
  name: string;
  description: string;
  host: string;
  port: number;
  use_tls: boolean;
  use_ssl: boolean;
  help_url?: string;
  fields: { key: string; label: string; type: string; required: boolean; placeholder?: string; description?: string; default?: string; options?: { value: string; label: string }[] }[];
}

/** Some server names depend on what the person fills in, such as a region. */
const serverOf = ({ host }: Provider, login: Record<string, string>) => host.replace(/\{(\w+)\}/g, (gap, key) => login[key]?.trim() || gap);
const defaults = (p: Provider) => Object.fromEntries(p.fields.filter((f) => f.default).map((f) => [f.key, f.default!]));

/** What has to be true of the sender address with this provider. */
function senderHint({ id, name, host }: Provider) {
  if (/sendgrid\.net$|amazonaws\.com$|postmarkapp\.com$|resend\.com$/.test(host)) return `It has to be verified in ${name}.`;
  if (/gmail|outlook|office365|yahoo|smtp\.mail\.me|aol|fastmail|gmx|yandex/.test(host) || id === 'zoho') return 'The address you sign in with, or one at a domain you own.';
  return "At a domain you own. You'll verify it in Settings.";
}

export function EmailServiceModalNew({ onClose, onSaved }: { onClose: () => void; onSaved: () => unknown }) {
  const [providers, setProviders] = useState<Provider[] | null>(null);
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<Provider | null>(null);
  const [sender, setSender] = useState({ name: '', from_email: '', from_name: '', reply_to_email: '' });
  const [login, setLogin] = useState<Record<string, string>>({});
  const [gmail, setGmail] = useState(false);
  const [saving, setSaving] = useState(false);
  const act = useAction();

  useEffect(() => {
    void act(async () => setProviders((await emailServiceAPI.providers()).data.data ?? []), 'The list of providers could not be loaded').then((ok) => ok || onClose());
    googleAPI.status().then((res) => setGmail(Boolean(res.data.gmail))).catch(() => undefined);
    // Loads once when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (p: Provider) => {
    setPicked(p);
    setSender((s) => ({ ...s, name: p.name }));
    setLogin(defaults(p));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!picked) return;
    setSaving(true);
    const { port, use_tls, use_ssl } = picked;
    const host = serverOf(picked, login);
    const ok = await act(() => emailServiceAPI.create({
      ...sender,
      project_id: useProjectStore.getState().currentProject?.id,
      provider: 'smtp',
      configuration: { provider: picked.id, host, port, use_tls, use_ssl, ...login },
      reply_to_email: sender.reply_to_email || undefined,
      is_default: false,
    }), `${sender.name} was not added`, `${sender.name} was added`);
    setSaving(false);
    if (!ok) return;
    onClose();
    await onSaved();
  };

  if (!picked) {
    const found = (providers ?? []).filter((p) => `${p.name} ${serverOf(p, defaults(p))}`.toLowerCase().includes(search.toLowerCase()));
    return (
      <Modal wide title="Add a provider" description="Use an account you already have. You keep paying the provider directly." onClose={onClose}>
        {!providers ? <Loading label="Loading providers" /> : (
          <>
            <SearchBox label="Search providers" placeholder="Search providers" value={search} onChange={setSearch} />
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {found.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => pick(p)} className="flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary">
                    <ProviderLogo provider={p.name} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{p.name}</span>
                      <span className="block truncate text-sm text-muted-foreground">{serverOf(p, defaults(p)).includes('{') ? 'Choose your region' : serverOf(p, defaults(p)) || 'Your own server address'}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {found.length === 0 && <p className="py-8 text-center text-muted-foreground">Not listed. Search for “SMTP” and enter its server details yourself.</p>}
          </>
        )}
      </Modal>
    );
  }

  const server = serverOf(picked, login);
  return (
    <Modal title={`Connect ${picked.name}`} onClose={onClose}>
      {picked.id === 'gmail' && gmail && (
        <div className="mb-6 border-b pb-6">
          <ConnectGmailButton projectID={useProjectStore.getState().currentProject?.id}>Connect with Google</ConnectGmailButton>
          <p className="mt-2 text-sm text-muted-foreground">LeapMailr can then send from your address. It can&apos;t read your mail. Or use an app password below.</p>
        </div>
      )}
      <form onSubmit={save} className="space-y-6">
        <fieldset className="space-y-4">
          <legend className="font-semibold">What people see</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Sender address" type="email" required hint={senderHint(picked)} placeholder="hello@yourdomain.com" value={sender.from_email} onChange={(e) => setSender({ ...sender, from_email: e.target.value })} />
            <TextField label="Sender name" placeholder="Your company" value={sender.from_name} onChange={(e) => setSender({ ...sender, from_name: e.target.value })} />
          </div>
          <TextField label="Replies go to (optional)" type="email" placeholder={sender.from_email || 'support@yourdomain.com'} value={sender.reply_to_email} onChange={(e) => setSender({ ...sender, reply_to_email: e.target.value })} />
        </fieldset>
        <fieldset className="space-y-4">
          <legend className="font-semibold">Login details</legend>
          {server && <p className="text-muted-foreground">{!server.includes('{') && `Connects to ${server}, port ${picked.port}. `}Details are encrypted before they are saved.</p>}
          {picked.fields.filter((f) => f.key !== 'from_email').map((f) => f.options ? (
            <SelectField key={f.key} label={f.label} required={f.required} hint={f.description} value={login[f.key] ?? ''} onChange={(e) => setLogin({ ...login, [f.key]: e.target.value })}>
              <option value="" disabled>Choose</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </SelectField>
          ) : (
            <TextField key={f.key} label={f.label} type={f.type} required={f.required} placeholder={f.placeholder} hint={f.description} autoComplete="off" value={login[f.key] ?? ''} onChange={(e) => setLogin({ ...login, [f.key]: e.target.value })} />
          ))}
          {picked.help_url && (
            <a href={picked.help_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded font-medium text-primary hover:underline">Where to find these <ExternalLink className="h-4 w-4" aria-label="opens in a new tab" /></a>
          )}
        </fieldset>
        <TextField label="Name in LeapMailr" required value={sender.name} onChange={(e) => setSender({ ...sender, name: e.target.value })} />
        <div className="flex justify-between gap-2">
          <Button type="button" variant="outline" onClick={() => setPicked(null)}>Back</Button>
          <Button type="submit" disabled={saving}>Add provider</Button>
        </div>
      </form>
    </Modal>
  );
}
