'use client';

import { useState } from 'react';
import { TextField } from '@/components/field';
import { Modal } from '@/components/modal';
import { Button } from '@/components/ui/button';
import { useAction } from '@/hooks/use-action';
import { projectAPI } from '@/lib/api';
import type { Project } from '@/types/project';

const colors = [['#3b82f6', 'Blue'], ['#8b5cf6', 'Purple'], ['#ec4899', 'Pink'], ['#10b981', 'Green'], ['#f59e0b', 'Orange'], ['#ef4444', 'Red'], ['#06b6d4', 'Cyan'], ['#84cc16', 'Lime']];

export function ProjectForm({ project, onClose, onSaved }: { project?: Project; onClose: () => void; onSaved: () => unknown }) {
  const [draft, setDraft] = useState({ name: project?.name ?? '', description: project?.description ?? '', color: project?.color ?? colors[0][0] });
  const act = useAction();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    // The switcher's menu holds this form, so the event must not reach a form around it.
    e.stopPropagation();
    const ok = await act(
      () => (project ? projectAPI.update(project.id, draft) : projectAPI.create({ ...draft, is_default: false })),
      'The project was not saved',
      project ? 'Project saved' : `${draft.name} was created`,
    );
    if (!ok) return;
    onClose();
    await onSaved();
  };

  return (
    <Modal title={project ? 'Edit project' : 'New project'} description="A project keeps its own providers and templates, for example one per app or client." onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <TextField label="Name" required maxLength={100} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        <TextField label="Description (optional)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Color</legend>
          <div className="flex flex-wrap gap-3">
            {colors.map(([value, name]) => (
              <button key={value} type="button" aria-label={name} aria-pressed={draft.color === value} onClick={() => setDraft({ ...draft, color: value })}
                className={`h-7 w-7 rounded-full ${draft.color === value ? 'ring-2 ring-foreground ring-offset-2 ring-offset-popover' : ''}`} style={{ backgroundColor: value }} />
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">{project ? 'Save' : 'Create project'}</Button>
        </div>
      </form>
    </Modal>
  );
}
