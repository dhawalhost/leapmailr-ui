'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useAction } from '@/hooks/use-action';
import { googleAPI } from '@/lib/api';

// Colors, logo and wording follow Google's branding guidelines.
const googleStyle = 'flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-[#747775] bg-white px-3 text-[15px] font-medium text-[#1f1f1f] transition-colors hover:bg-[#f2f2f2]';

/** Opens Google's page to pick a Gmail account to send from. */
export function ConnectGmailButton({ projectID, children }: { projectID?: string; children: string }) {
  const act = useAction();
  const open = () => act(async () => {
    window.location.href = (await googleAPI.gmail(projectID)).data.url;
  }, 'Google could not be opened');
  return (
    <button type="button" onClick={open} className={googleStyle}>
      <Image src="/assets/google-g.png" alt="" width={18} height={18} unoptimized />
      {children}
    </button>
  );
}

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
      <a href={googleAPI.signInURL} className={googleStyle}>
        <Image src="/assets/google-g.png" alt="" width={18} height={18} unoptimized />
        Continue with Google
      </a>
      <p className="mt-2 text-sm text-muted-foreground">We receive your name and email address. <Link href="/privacy#google-user-data" className="underline hover:text-foreground">Privacy policy</Link></p>
    </>
  );
}
