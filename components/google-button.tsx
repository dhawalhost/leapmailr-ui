'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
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
      {/* Colors, logo and wording follow Google's branding guidelines. */}
      <a href={googleAPI.signInURL} className="flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-[#747775] bg-white px-3 text-[15px] font-medium text-[#1f1f1f] transition-colors hover:bg-[#f2f2f2]">
        <Image src="/assets/google-g.png" alt="" width={18} height={18} unoptimized />
        Continue with Google
      </a>
      <p className="mt-2 text-sm text-muted-foreground">We receive your name and email address. <Link href="/privacy#google-user-data" className="underline hover:text-foreground">Privacy policy</Link></p>
    </>
  );
}
