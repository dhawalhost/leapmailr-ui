'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { googleAPI } from '@/lib/api';

/** Shown only if the server is set up for Google. */
export function GoogleButton() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    googleAPI.options().then((res) => setEnabled(Boolean(res.data.google))).catch(() => {});
  }, []);
  if (!enabled) return null;
  return (
    <>
      <p className="my-4 flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</p>
      <Button asChild variant="outline" className="w-full"><a href={googleAPI.signInURL}>Continue with Google</a></Button>
    </>
  );
}
