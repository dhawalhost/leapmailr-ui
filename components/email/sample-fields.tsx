'use client';

import { Plus, X } from 'lucide-react';
import { TextField } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Needs, Values } from '@/lib/template-variables';

/** Inputs for what a template needs: one for each detail, and rows for lists. */
export function SampleFields({ needs, values, wide = false, onChange }: { needs: Needs; values: Values; wide?: boolean; onChange: (values: Values) => void }) {
  return (
    <div className="space-y-4">
      <div className={`grid gap-4 ${wide ? 'sm:grid-cols-2' : ''}`}>
        {needs.variables.map((v) => <TextField key={v} label={v} value={String(values[v] ?? '')} onChange={(e) => onChange({ ...values, [v]: e.target.value })} />)}
      </div>
      {Object.entries(needs.lists).map(([name, fields]) => {
        const rows = Array.isArray(values[name]) ? values[name] as Values[] : [];
        const set = (next: Values[]) => onChange({ ...values, [name]: next });
        return (
          <fieldset key={name}>
            <legend className="mb-1.5 text-sm font-medium">{name}</legend>
            <div className="space-y-2">
              {rows.map((row, i) => (
                <div key={i} className="flex gap-1.5">
                  {fields.map((f) => <Input key={f} aria-label={`${f}, row ${i + 1}`} placeholder={f} className="min-w-0 flex-1 px-2.5" value={String(row?.[f] ?? '')} onChange={(e) => set(rows.with(i, { ...row, [f]: e.target.value }))} />)}
                  <Button type="button" variant="ghost" size="icon" className="w-8 shrink-0" aria-label={`Remove row ${i + 1}`} onClick={() => set(rows.toSpliced(i, 1))}><X /></Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => set([...rows, Object.fromEntries(fields.map((f) => [f, '']))])}><Plus aria-hidden />Add a row</Button>
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
