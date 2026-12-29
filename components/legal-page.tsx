import Image from 'next/image';
import Link from 'next/link';

export const CONTACT = 'contact@dhawalhost.com';

export type Section = { title: string; body: (string | string[])[] };

// Strings are paragraphs, arrays are bullet lists.
export function LegalPage({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: Section[] }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-5">
          <Link href="/" aria-label="LeapMailr home">
            <Image src="/assets/leapmailr.svg" alt="LeapMailr" width={120} height={32} className="h-4 w-auto" />
          </Link>
          <nav className="flex gap-6 text-sm text-muted-foreground">
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated {updated}</p>
        <p className="mt-8 leading-relaxed">{intro}</p>
        {sections.map((section) => (
          <section key={section.title} id={section.title.toLowerCase().replace(/[^a-z]+/g, '-')} className="mt-10">
            <h2 className="text-xl font-semibold">{section.title}</h2>
            {section.body.map((block, i) =>
              Array.isArray(block) ? (
                <ul key={i} className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
                  {block.map((item) => <li key={item}>{item}</li>)}
                </ul>
              ) : (
                <p key={i} className="mt-3 leading-relaxed text-muted-foreground">{block}</p>
              ),
            )}
          </section>
        ))}
        <section className="mt-10">
          <h2 className="text-xl font-semibold">Contact</h2>
          <p className="mt-3 text-muted-foreground">
            Write to <a href={`mailto:${CONTACT}`} className="text-primary hover:underline">{CONTACT}</a>.
          </p>
        </section>
      </main>
    </div>
  );
}
