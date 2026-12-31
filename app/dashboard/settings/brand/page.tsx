'use client';

import { BrandForm } from '@/components/email/brand-form';
import { Loading, PageHeader } from '@/components/page';
import { useProjectStore } from '@/lib/store';

export default function BrandPage() {
  const project = useProjectStore((s) => s.currentProject);
  if (!project) return <Loading label="Loading your brand assets" />;
  return (
    <>
      <PageHeader title="Brand assets" description={`New templates in ${project.name} start with these. Templates you already have keep their look until you change it in the editor.`} />
      <BrandForm key={project.id} project={project} />
    </>
  );
}
