'use client';

import { useState } from 'react';
import { Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCopy } from '@/hooks/use-copy';

/** Code with a copy button, and a choice of languages if there are several. */
export function Code({ samples }: { samples: Record<string, string> }) {
  const names = Object.keys(samples);
  const [shown, setShown] = useState(names[0]);
  const copy = useCopy();
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <div className="flex h-10 items-center gap-1 border-b pl-4 pr-1">
        {names.length === 1 ? <span className="text-sm text-muted-foreground">{shown}</span> : names.map((name) => (
          <button key={name} type="button" aria-pressed={name === shown} onClick={() => setShown(name)} className={`-ml-2 mr-2 h-7 rounded-md px-2 text-sm font-medium ${name === shown ? 'bg-muted text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>{name}</button>
        ))}
        <Button variant="ghost" size="icon" className="ml-auto h-8 w-8" aria-label={`Copy ${shown}`} onClick={() => copy(samples[shown], shown)}><Copy /></Button>
      </div>
      <pre tabIndex={0} aria-label={shown} className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">{samples[shown]}</pre>
    </div>
  );
}
