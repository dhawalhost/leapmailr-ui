'use client';

import { useCallback, useEffect, useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, ChevronsUpDown } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ProjectForm } from '@/components/project-form';
import { useAction } from '@/hooks/use-action';
import { projectAPI } from '@/lib/api';
import { useProjectStore } from '@/lib/store';

const Dot = ({ color }: { color?: string }) => <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground" style={{ backgroundColor: color }} />;

export function ProjectSwitcher() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const { currentProject, projects, setCurrentProject, setProjects } = useProjectStore();
  const act = useAction();

  const load = useCallback(() => act(async () => setProjects((await projectAPI.list()).data), 'Projects could not be loaded'), [act, setProjects]);
  useEffect(() => {
    void load();
  }, [load]);

  const item = 'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[15px] outline-none data-[highlighted]:bg-muted';

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger aria-label={`Project: ${currentProject?.name ?? 'none'}`} className="flex h-10 w-full shrink-0 items-center gap-2.5 rounded-lg border border-input bg-card px-3 text-left text-[15px] font-medium">
          <Dot color={currentProject?.color} />
          <span className="min-w-0 flex-1 truncate">{currentProject?.name ?? 'Choose a project'}</span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="start" sideOffset={6} className="z-50 w-[var(--radix-dropdown-menu-trigger-width)] rounded-xl border bg-popover p-1.5">
            {projects.map((p) => (
              <DropdownMenu.Item key={p.id} className={item} onSelect={() => setCurrentProject(p)}>
                <Dot color={p.color} />
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                {p.id === currentProject?.id && <Check className="h-4 w-4 text-primary" aria-label="Selected" />}
              </DropdownMenu.Item>
            ))}
            <DropdownMenu.Separator className="my-1.5 h-px bg-border" />
            <DropdownMenu.Item className={item} onSelect={() => setCreating(true)}>New project</DropdownMenu.Item>
            <DropdownMenu.Item className={item} onSelect={() => router.push('/dashboard/projects')}>Manage projects</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      {creating && <ProjectForm onClose={() => setCreating(false)} onSaved={load} />}
    </>
  );
}
