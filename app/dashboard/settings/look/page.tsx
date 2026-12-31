'use client';

import { BrandForm } from '@/components/email/brand-form';
import { Loading, PageHeader } from '@/components/page';
import { useProjectStore } from '@/lib/store';

export default function LookPage() {
  const project = useProjectStore((s) => s.currentProject);
  if (!project) return <Loading label="Loading the look" />;
  return (
    <>
      <PageHeader title="Email look" description={`The logo, colors and font of every email you make with blocks in ${project.name}. Saving also updates the templates you already have.`} />
      <BrandForm key={project.id} project={project} />
    </>
  );
}
