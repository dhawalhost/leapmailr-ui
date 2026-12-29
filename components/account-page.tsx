import Image from 'next/image';
import Link from 'next/link';

/** Shared frame for signing in, signing up and recovering an account. */
export function AccountPage({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[26rem] flex-col justify-center px-5 py-12">
      <Link href="/" className="mb-10 w-fit rounded"><Image src="/assets/leapmailr.svg" alt="LeapMailr" width={120} height={16} className="h-4 w-auto" priority /></Link>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {description && <p className="mt-1 text-muted-foreground">{description}</p>}
      <div className="mt-6">{children}</div>
    </main>
  );
}

export const FormError = ({ children }: { children: string }) =>
  children ? <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive">{children}</p> : null;

/** The token is in the URL fragment, which is never sent to a server. */
export const readToken = () => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';
