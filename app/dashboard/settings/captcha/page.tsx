'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { SelectField, TextField } from '@/components/field';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Empty, Loading, PageHeader, rows } from '@/components/page';
import { RowMenu } from '@/components/row-menu';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { api } from '@/lib/api';

interface Captcha {
  id: string;
  provider: 'recaptcha_v2' | 'hcaptcha';
  site_key: string;
  domains: string[] | null;
  is_active: boolean;
}

const names = { recaptcha_v2: 'Google reCAPTCHA v2', hcaptcha: 'hCaptcha' };
const blank = { provider: 'hcaptcha', site_key: '', secret_key: '', domains: '' };

export default function CaptchaPage() {
  const act = useAction();
  const [list, setList] = useState<Captcha[] | null>(null);
  const [draft, setDraft] = useState<typeof blank | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  const load = useCallback(async () => {
    const ok = await act(async () => setList((await api.get('/captcha')).data.captcha_configs ?? []), 'CAPTCHA settings could not be loaded');
    if (!ok) setList((l) => l ?? []);
  }, [act]);
  useEffect(() => {
    void load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const body = { ...draft, domains: draft.domains.split(/[\s,]+/).filter(Boolean), is_active: true };
    if (!(await act(() => api.post('/captcha', body), 'The CAPTCHA was not added', 'CAPTCHA added'))) return;
    setDraft(null);
    await load();
  };

  const toggle = async (c: Captcha) => {
    if (await act(() => api.put(`/captcha/${c.id}`, { is_active: !c.is_active }), 'The CAPTCHA was not changed', c.is_active ? 'CAPTCHA turned off' : 'CAPTCHA turned on')) await load();
  };
  const remove = (c: Captcha) => setQuestion({
    title: `Delete this ${names[c.provider]}?`,
    description: 'Choose another CAPTCHA, or none, in each form that uses it.',
    action: 'Delete CAPTCHA',
    run: async () => {
      if (await act(() => api.delete(`/captcha/${c.id}`), 'The CAPTCHA was not deleted', 'CAPTCHA deleted')) await load();
    },
  });

  return (
    <>
      <PageHeader title="CAPTCHA" description="Stops bots from submitting your forms. Add your keys here, pick the CAPTCHA in a form's settings, then put the provider's widget inside that form on your website.">
        <Button onClick={() => setDraft(blank)}><Plus aria-hidden />Add CAPTCHA</Button>
      </PageHeader>
      {!list ? <Loading label="Loading CAPTCHA settings" /> : list.length === 0 ? <Empty title="No CAPTCHA yet">Forms already ignore simple bots with a hidden field. Add a CAPTCHA if spam still gets through.</Empty> : (
        <ul className={rows}>
          {list.map((c) => (
            <li key={c.id} className="flex items-center gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{names[c.provider]}{!c.is_active && <span className="ml-2 font-normal text-muted-foreground">Turned off</span>}</p>
                <p className="truncate text-[15px] text-muted-foreground">Site key {c.site_key}{c.domains?.length ? `, only on ${c.domains.join(', ')}` : ''}</p>
              </div>
              <RowMenu label={`More for ${names[c.provider]}`} items={[{ name: c.is_active ? 'Turn off' : 'Turn on', run: () => void toggle(c) }, { name: 'Delete', danger: true, run: () => remove(c) }]} />
            </li>
          ))}
        </ul>
      )}
      {draft && (
        <Modal title="Add a CAPTCHA" description="Create the keys in your hCaptcha or Google reCAPTCHA account first." onClose={() => setDraft(null)}>
          <form onSubmit={add} className="space-y-4">
            <SelectField label="Service" value={draft.provider} onChange={(e) => setDraft({ ...draft, provider: e.target.value })}>
              {Object.entries(names).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </SelectField>
            <TextField label="Site key" required value={draft.site_key} onChange={(e) => setDraft({ ...draft, site_key: e.target.value })} />
            <TextField label="Secret key" type="password" autoComplete="off" required value={draft.secret_key} onChange={(e) => setDraft({ ...draft, secret_key: e.target.value })} />
            <TextField label="Only on these websites (optional)" placeholder="example.com, app.example.com" value={draft.domains} onChange={(e) => setDraft({ ...draft, domains: e.target.value })} />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
              <Button type="submit">Add CAPTCHA</Button>
            </div>
          </form>
        </Modal>
      )}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
