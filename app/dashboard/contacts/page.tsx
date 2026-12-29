'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { CheckField, TextField } from '@/components/field';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Empty, Filter, Loading, PageHeader, Pager, rows, SearchBox } from '@/components/page';
import { RowMenu } from '@/components/row-menu';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { useDebounced } from '@/hooks/use-debounced';
import { useToast } from '@/hooks/use-toast';
import { contactsAPI } from '@/lib/api';

const PAGE = 50;
const splitTags = (text: string) => text.split(/[;,]/).map((tag) => tag.trim()).filter(Boolean);

interface Contact {
  id: string;
  email: string;
  name: string;
  phone: string;
  company: string;
  source: string;
  metadata: Record<string, string>;
  tags: string[];
  is_subscribed: boolean;
  submission_count: number;
  created_at: string;
  updated_at: string;
}

interface ImportedContact {
  email: string;
  name?: string;
  phone?: string;
  company?: string;
  tags?: string[];
}

function parseCSVLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const nextChar = line[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
      continue;
    }

    current += char;
  }

  cells.push(current.trim());
  return cells;
}

async function parseContacts(file: File): Promise<ImportedContact[]> {
  const text = await file.text();
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error('The file needs a header row and at least one contact.');
  }

  const headers = parseCSVLine(lines[0]).map((header) => header.toLowerCase());
  const emailIndex = headers.indexOf('email');
  if (emailIndex === -1) {
    throw new Error('The file has no email column.');
  }

  const nameIndex = headers.indexOf('name');
  const phoneIndex = headers.indexOf('phone');
  const companyIndex = headers.indexOf('company');
  const tagsIndex = headers.indexOf('tags');

  return lines
    .slice(1)
    .map((line) => {
      const values = parseCSVLine(line);
      return {
        email: values[emailIndex] || '',
        name: nameIndex >= 0 ? values[nameIndex] || '' : '',
        phone: phoneIndex >= 0 ? values[phoneIndex] || '' : '',
        company: companyIndex >= 0 ? values[companyIndex] || '' : '',
        tags: tagsIndex >= 0 ? splitTags(values[tagsIndex] || '') : [],
      };
    })
    .filter((contact) => contact.email);
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [text, setText] = useState('');
  const [subscribed, setSubscribed] = useState('');
  const [editing, setEditing] = useState<Contact | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const search = useDebounced(text.trim());
  const act = useAction();

  const load = useCallback(async () => {
    const ok = await act(async () => {
      const { data } = await contactsAPI.list({ search: search || undefined, subscribed: subscribed ? subscribed === 'true' : undefined, limit: PAGE, offset });
      setContacts(data.contacts ?? []);
      setTotal(data.total ?? 0);
    }, 'Contacts could not be loaded');
    if (!ok) setContacts((c) => c ?? []);
  }, [act, offset, search, subscribed]);

  useEffect(() => {
    void load();
  }, [load]);

  const download = () => act(async () => {
    const res = await contactsAPI.export({ search: search || undefined, subscribed: subscribed ? subscribed === 'true' : undefined });
    const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'contacts.csv';
    link.click();
    URL.revokeObjectURL(url);
  }, 'The contacts were not exported');

  const remove = (c: Contact) => setQuestion({
    title: `Delete ${c.name || c.email}?`,
    description: 'Their details are removed from your contacts. Emails you sent them stay in your history.',
    action: 'Delete contact',
    run: async () => {
      if (await act(() => contactsAPI.delete(c.id), 'The contact was not deleted', 'Contact deleted')) await load();
    },
  });

  const filtered = Boolean(search || subscribed);

  return (
    <>
      <PageHeader title="Contacts" description="People you added, and people who filled in your forms.">
        <Button variant="outline" onClick={() => setImporting(true)}>Import</Button>
        <Button variant="outline" onClick={download} disabled={total === 0}>Export</Button>
        <Button onClick={() => setEditing('new')}><Plus aria-hidden />Add contact</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchBox label="Search contacts" placeholder="Name, email or company" value={text} onChange={(v) => { setText(v); setOffset(0); }} />
        <Filter label="Subscription" value={subscribed} options={[['', 'Everyone'], ['true', 'Subscribed'], ['false', 'Unsubscribed']]} onChange={(v) => { setSubscribed(v); setOffset(0); }} />
      </div>

      {!contacts ? <Loading label="Loading contacts" /> : contacts.length === 0 ? (
        filtered ? <Empty title="No contacts match">Try another name or filter.</Empty> : (
          <Empty title="No contacts yet">Add someone, import a CSV file, or turn on “Save people as contacts” in one of your forms.</Empty>
        )
      ) : (
        <ul className={rows}>
          {contacts.map((c) => (
            <li key={c.id} className="flex items-center gap-4 px-4 py-3">
              <div className="min-w-0 flex-1 md:grid md:grid-cols-[1.4fr_1fr_1fr] md:items-center md:gap-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{c.name || c.email}</p>
                  {c.name && <p className="truncate text-[15px] text-muted-foreground">{c.email}</p>}
                </div>
                <p className="truncate text-[15px] text-muted-foreground">{[c.company, c.phone].filter(Boolean).join(', ')}</p>
                <div className="flex flex-wrap gap-1.5">{(c.tags ?? []).map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}</div>
              </div>
              {!c.is_subscribed && <span className="text-[15px] text-muted-foreground">Unsubscribed</span>}
              <RowMenu label={`More for ${c.name || c.email}`} items={[{ name: 'Edit', run: () => setEditing(c) }, { name: 'Delete', danger: true, run: () => remove(c) }]} />
            </li>
          ))}
        </ul>
      )}
      <Pager offset={offset} size={PAGE} total={total} onChange={setOffset} />

      {editing && <ContactForm contact={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={load} />}
      {importing && <ImportForm onClose={() => setImporting(false)} onSaved={load} />}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}

function ContactForm({ contact, onClose, onSaved }: { contact?: Contact; onClose: () => void; onSaved: () => unknown }) {
  const [draft, setDraft] = useState({
    email: contact?.email ?? '', name: contact?.name ?? '', company: contact?.company ?? '', phone: contact?.phone ?? '',
    tags: (contact?.tags ?? []).join(', '), is_subscribed: contact?.is_subscribed ?? true,
  });
  const act = useAction();
  const set = (key: 'email' | 'name' | 'company' | 'phone' | 'tags') => (e: React.ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, [key]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { email, is_subscribed, ...rest } = draft;
    const body = { ...rest, tags: splitTags(draft.tags), metadata: contact?.metadata };
    const ok = await act(() => (contact ? contactsAPI.update(contact.id, { ...body, is_subscribed }) : contactsAPI.create({ ...body, email })), 'The contact was not saved', 'Contact saved');
    if (!ok) return;
    onClose();
    await onSaved();
  };

  return (
    <Modal title={contact ? `Edit ${contact.name || contact.email}` : 'Add a contact'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <TextField label="Email" type="email" required disabled={Boolean(contact)} value={draft.email} onChange={set('email')} />
        <TextField label="Name" value={draft.name} onChange={set('name')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Company" value={draft.company} onChange={set('company')} />
          <TextField label="Phone" type="tel" value={draft.phone} onChange={set('phone')} />
        </div>
        <TextField label="Tags" hint="Separate them with commas." value={draft.tags} onChange={set('tags')} />
        {contact && <CheckField label="Subscribed" checked={draft.is_subscribed} onChange={(e) => setDraft({ ...draft, is_subscribed: e.target.checked })} />}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">{contact ? 'Save' : 'Add contact'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function ImportForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => unknown }) {
  const [file, setFile] = useState<File | null>(null);
  const { toast } = useToast();
  const act = useAction();

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    const ok = await act(async () => {
      const contacts = await parseContacts(file);
      if (contacts.length === 0) throw new Error('No row in this file has an email address.');
      const { data } = await contactsAPI.import({ contacts, source: 'import' });
      toast({ title: `${data.imported} of ${contacts.length} contacts imported` });
    }, 'The file was not imported');
    if (!ok) return;
    onClose();
    await onSaved();
  };

  return (
    <Modal title="Import contacts" description="Choose a CSV file with an email column. Name, phone, company and tags columns are read too." onClose={onClose}>
      <form onSubmit={run} className="space-y-4">
        <TextField label="CSV file" type="file" accept=".csv,text/csv" required inputClassName="py-2" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={!file}>Import</Button>
        </div>
      </form>
    </Modal>
  );
}
