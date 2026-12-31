'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loading } from '@/components/page';
import { TemplateEditor } from '@/components/template-editor';
import { templateAPI } from '@/lib/api';
import type { Template } from '@/lib/template-variables';

export default function NewTemplatePage() {
  const params = useSearchParams();
  const from = params.get('from');
  const [initial, setInitial] = useState<Partial<Template> | null>(from ? null : {});

  useEffect(() => {
    if (!from) return;
    templateAPI.get(from)
      .then((res) => setInitial({ ...res.data.data, id: undefined, project_id: undefined }))
      .catch(() => setInitial({}));
  }, [from]);

  return initial ? <TemplateEditor initial={initial} html={params.get('mode') === 'html'} /> : <Loading label="Loading template" />;
}
