import Image from 'next/image';
import Link from 'next/link';

/** Shared frame for the password reset and email verification pages. */
export function AccountPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
      <div className="w-full max-w-md rounded-3xl border border-border/70 bg-card p-8">
        <Link href="/"><Image src="/assets/leapmailr.svg" alt="LeapMailr" width={120} height={32} className="mb-8 h-4 w-auto" /></Link>
        <h1 className="mb-4 text-2xl font-bold tracking-tight">{title}</h1>
        {children}
      </div>
    </main>
  );
}

/** The token is in the URL fragment, which is never sent to a server. */
export const readToken = () => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';
