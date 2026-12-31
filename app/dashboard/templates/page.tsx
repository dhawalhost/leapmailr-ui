'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { Confirm, Modal, type Question } from '@/components/modal';
import { Empty, Loading, PageHeader, rows, SearchBox } from '@/components/page';
import { RowMenu } from '@/components/row-menu';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { templateAPI } from '@/lib/api';
import { useProjectStore } from '@/lib/store';
import { fillVariables, needsOfTemplate, type Template, variablesOf, withPlaceholders } from '@/lib/template-variables';

const Preview = ({ template, className }: { template: Template; className: string }) => (
  <iframe
    title={`Preview of ${template.name}`}
    sandbox=""
    tabIndex={-1}
    srcDoc={fillVariables(template.html_content ?? '', withPlaceholders(needsOfTemplate(template), template.sample_data ?? {}))}
    className={`bg-white ${className}`}
  />
);

export default function TemplatesPage() {
  const router = useRouter();
  const act = useAction();
  const currentProject = useProjectStore((state) => state.currentProject);
  const [templates, setTemplates] = useState<Template[] | null>(null);
  const [starters, setStarters] = useState<Template[]>([]);
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState<Template | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  const load = useCallback(async () => {
    const ok = await act(async () => setTemplates((await templateAPI.list({ limit: 500, ...(currentProject ? { project_id: currentProject.id } : {}) })).data.data ?? []), 'Templates could not be loaded');
    if (!ok) setTemplates((t) => t ?? []);
  }, [act, currentProject]);

  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    void act(async () => setStarters((await templateAPI.defaults()).data.data ?? []), 'Starter templates could not be loaded');
  }, [act]);

  const remove = (t: Template) => setQuestion({
    title: `Delete ${t.name}?`,
    description: 'Code or forms that still use this template will get an error. Emails already sent stay in your history.',
    action: 'Delete template',
    run: async () => {
      if (await act(() => templateAPI.delete(t.id), `${t.name} was not deleted`, `${t.name} was deleted`)) await load();
    },
  });

  const found = (templates ?? []).filter((t) => `${t.name} ${t.subject}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeader title="Templates" description="Write an email once and send it with different details each time.">
        <Button asChild variant="outline"><Link href="/dashboard/templates/new?mode=html">Write HTML</Link></Button>
        <Button asChild><Link href="/dashboard/templates/new"><Plus aria-hidden />New template</Link></Button>
      </PageHeader>

      {!templates ? <Loading label="Loading templates" /> : templates.length === 0 ? (
        <Empty title="No templates yet">Write one from scratch, or start from one of the designs below.</Empty>
      ) : (
        <>
          {templates.length > 8 && <div className="mb-4 flex"><SearchBox label="Search templates" placeholder="Name or subject" value={search} onChange={setSearch} /></div>}
          {found.length === 0 ? <Empty title="No templates match">Try another name or subject.</Empty> : (
            <ul className={rows}>
              {found.map((t) => {
                const vars = variablesOf(t);
                return (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
                    <div className="min-w-0 flex-1 basis-56">
                      <Link href={`/dashboard/templates/${t.id}/edit`} className="rounded font-semibold hover:underline">{t.name}</Link>
                      <p className="truncate text-[15px] text-muted-foreground">{t.subject}</p>
                    </div>
                    {vars.length > 0 && <p className="hidden max-w-64 truncate text-[15px] text-muted-foreground md:block">{vars.join(', ')}</p>}
                    <div className="flex items-center gap-1">
                      <Button asChild variant="outline" size="sm"><Link href={`/dashboard/send?template=${t.id}`}>Send</Link></Button>
                      <Button variant="outline" size="sm" onClick={() => setShown(t)}>Preview</Button>
                      <RowMenu label={`More for ${t.name}`} items={[
                        { name: 'Edit', run: () => router.push(`/dashboard/templates/${t.id}/edit`) },
                        { name: 'Duplicate', run: () => router.push(`/dashboard/templates/new?from=${t.id}`) },
                        { name: 'Delete', danger: true, run: () => remove(t) },
                      ]} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {starters.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold">Start from a design</h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {starters.map((t) => (
              <li key={t.id}>
                <Link href={`/dashboard/templates/new?from=${t.id}`} className="group block rounded-xl">
                  <span aria-hidden className="block h-44 overflow-hidden rounded-xl border bg-white transition-colors group-hover:border-primary">
                    <Preview template={t} className="pointer-events-none h-[200%] w-[200%] origin-top-left scale-50" />
                  </span>
                  <span className="mt-2 block font-medium">{t.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {shown && (
        <Modal wide title={shown.name} description={shown.subject} onClose={() => setShown(null)}>
          <Preview template={shown} className="h-[60vh] w-full rounded-lg border" />
        </Modal>
      )}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
