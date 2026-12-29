'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Loading } from '@/components/page';
import { TemplateEditor } from '@/components/template-editor';
import { templateAPI } from '@/lib/api';
import type { Template } from '@/lib/template-variables';

export default function NewTemplatePage() {
  const from = useSearchParams().get('from');
  const [initial, setInitial] = useState<Partial<Template> | null>(from ? null : {});

  useEffect(() => {
    if (!from) return;
    templateAPI.get(from)
      .then((res) => setInitial({ ...res.data.data, id: undefined }))
      .catch(() => setInitial({}));
  }, [from]);

  return initial ? <TemplateEditor initial={initial} /> : <Loading label="Loading template" />;
}
