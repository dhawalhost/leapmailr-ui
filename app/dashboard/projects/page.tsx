'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Confirm, type Question } from '@/components/modal';
import { PageHeader, rows } from '@/components/page';
import { ProjectForm } from '@/components/project-form';
import { RowMenu } from '@/components/row-menu';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { projectAPI } from '@/lib/api';
import { useProjectStore } from '@/lib/store';
import type { Project } from '@/types/project';

export default function ProjectsPage() {
  const { projects, currentProject, setProjects, setCurrentProject } = useProjectStore();
  const [form, setForm] = useState<{ project?: Project } | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const act = useAction();

  const load = useCallback(() => act(async () => setProjects((await projectAPI.list()).data), 'Projects could not be loaded'), [act, setProjects]);
  useEffect(() => {
    void load();
  }, [load]);

  const makeDefault = async (p: Project) => {
    if (await act(() => projectAPI.setDefault(p.id), 'The default project was not changed', `${p.name} is now the default project`)) await load();
  };
  const remove = (p: Project) => setQuestion({
    title: `Delete ${p.name}?`,
    description: 'A project can be deleted once it has no providers or templates. Emails already sent stay in your history.',
    action: 'Delete project',
    run: async () => {
      if (await act(() => projectAPI.delete(p.id), `${p.name} was not deleted`, `${p.name} was deleted`)) await load();
    },
  });

  return (
    <>
      <PageHeader title="Projects" description="A project keeps its own providers and templates, for example one per app or client.">
        <Button onClick={() => setForm({})}><Plus aria-hidden />New project</Button>
      </PageHeader>
      <ul className={rows}>
        {projects.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
            <span aria-hidden className="h-3 w-3 rounded-full" style={{ backgroundColor: p.color }} />
            <div className="min-w-0 flex-1 basis-48">
              <p className="truncate font-semibold">{p.name}</p>
              {(p.is_default || p.description) && <p className="truncate text-[15px] text-muted-foreground">{p.is_default ? 'Opens when you sign in' : p.description}</p>}
            </div>
            {p.id === currentProject?.id ? <span className="text-[15px] font-medium text-primary">Open now</span>
              : <Button variant="outline" size="sm" onClick={() => setCurrentProject(p)}>Open</Button>}
            <RowMenu label={`More for ${p.name}`} items={[
              { name: 'Edit', run: () => setForm({ project: p }) },
              ...(p.is_default ? [] : [{ name: 'Make default', run: () => void makeDefault(p) }, { name: 'Delete', danger: true, run: () => remove(p) }]),
            ]} />
          </li>
        ))}
      </ul>
      {form && <ProjectForm project={form.project} onClose={() => setForm(null)} onSaved={load} />}
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </>
  );
}
