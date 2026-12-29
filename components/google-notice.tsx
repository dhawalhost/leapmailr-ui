'use client';

import { useSearchParams } from 'next/navigation';
import { googleProblems } from '@/lib/google';

/** Says how a visit to Google's page went, after the server sends people back here. */
export function GoogleNotice({ done }: { done: string }) {
  const params = useSearchParams();
  const problem = params.get('error');
  if (!problem && !params.get('done')) return null;
  return (
    <p role="status" className={`mb-6 max-w-[72ch] rounded-lg px-4 py-3 ${problem ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
      {problem ? googleProblems[problem] ?? googleProblems.failed : done}
    </p>
  );
}
