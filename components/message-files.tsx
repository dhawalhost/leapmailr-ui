'use client';

import { Download, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { inboxAPI, readBlobError } from '@/lib/api';

export interface MessageFile {
  id: string;
  name: string;
  size: number;
  status: 'waiting' | 'clean' | 'unchecked' | 'blocked';
  virus?: string;
}

const size = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1000)).toLocaleString()} KB` : `${(bytes / 1e6).toLocaleString(undefined, { maximumFractionDigits: 1 })} MB`);

const notes = {
  waiting: 'Being checked for viruses',
  clean: 'No virus found',
  unchecked: 'Not checked for viruses',
  blocked: 'Deleted, because it had a virus',
};

/** The files that came with a form message. */
export function MessageFiles({ message, files }: { message: string; files: MessageFile[] }) {
  const act = useAction();
  if (files.length === 0) return null;

  const download = (f: MessageFile) => act(async () => {
    const { data } = await inboxAPI.file(message, f.id).catch(async (error) => { throw await readBlobError(error); });
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = f.name;
    link.click();
    URL.revokeObjectURL(url);
  }, `${f.name} was not downloaded`);

  return (
    <ul aria-label="Files" className="divide-y border-t">
      {files.map((f) => (
        <li key={f.id} className="flex items-center gap-3 px-5 py-3">
          <Paperclip className="h-[18px] w-[18px] shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className={`break-words font-medium ${f.status === 'blocked' ? 'text-muted-foreground line-through' : ''}`}>{f.name}</p>
            <p className={`text-sm ${f.status === 'blocked' ? 'text-destructive' : 'text-muted-foreground'}`}>{size(f.size)}. {notes[f.status]}{f.virus && ` (${f.virus})`}</p>
          </div>
          {(f.status === 'clean' || f.status === 'unchecked') && <Button variant="outline" size="sm" aria-label={`Download ${f.name}`} onClick={() => download(f)}><Download aria-hidden />Download</Button>}
        </li>
      ))}
    </ul>
  );
}
