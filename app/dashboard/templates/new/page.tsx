'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loading } from '@/components/page';
import { TemplateEditor } from '@/components/template-editor';
import { projectAPI, templateAPI } from '@/lib/api';
import { useProjectStore } from '@/lib/store';
import type { Template } from '@/lib/template-variables';

export default function NewTemplatePage() {
  const params = useSearchParams();
  const from = params.get('from');
  const [initial, setInitial] = useState<Partial<Template> | null>(null);

  useEffect(() => {
    // The project comes along, because the new template starts with its brand assets.
    const projects = projectAPI.list().then((res) => useProjectStore.getState().setProjects(res.data)).catch(() => undefined);
    const copy: Promise<Partial<Template>> = from
      ? templateAPI.get(from).then((res) => ({ ...res.data.data, id: undefined, project_id: undefined })).catch(() => ({}))
      : Promise.resolve({});
    void Promise.all([copy, projects]).then(([t]) => setInitial(t));
  }, [from]);

  return initial ? <TemplateEditor initial={initial} html={params.get('mode') === 'html'} /> : <Loading label="Loading template" />;
}
