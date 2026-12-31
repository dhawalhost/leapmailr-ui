'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Empty, Loading } from '@/components/page';
import { TemplateEditor } from '@/components/template-editor';
import { Button } from '@/components/ui/button';
import { templateAPI } from '@/lib/api';
import type { Template } from '@/lib/template-variables';

export default function EditTemplatePage() {
  const { id } = useParams<{ id: string }>();
  const [template, setTemplate] = useState<Template | null>();

  useEffect(() => {
    templateAPI.get(id).then((res) => setTemplate(res.data.data)).catch(() => setTemplate(null));
  }, [id]);

  if (template === undefined) return <Loading label="Loading template" />;
  if (template === null) return <Empty title="Template not found"><Button asChild variant="outline"><Link href="/dashboard/templates">Back to templates</Link></Button></Empty>;
  return <TemplateEditor key={template.id} initial={template} />;
}
