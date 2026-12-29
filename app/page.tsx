import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const REPO = 'https://github.com/dhawalhost/leapmailr';

const log = [
  { time: '09:14:02', via: 'Main provider', result: 'Connection refused', ok: false },
  { time: '09:14:02', via: 'Backup provider', result: 'Accepted', ok: true },
];

const features = [
  ['Keep your providers', 'Connect SendGrid, Amazon SES, Mailgun, Gmail or any SMTP server with the account you already have.'],
  ['Know what happened', 'Every email shows each attempt, which provider was used and the exact error if it was refused.'],
  ['Retry without doubling up', 'Send the same Idempotency-Key twice and your customer still gets one email.'],
  ['Survive a restart', 'Emails are saved to Postgres before the API answers, so a deploy or crash does not lose them.'],
  ['Edit emails without a deploy', 'Templates live in the dashboard, with variables, a preview and earlier versions you can restore.'],
  ['Forms without a server', 'Paste a few lines of HTML into a static site and submissions arrive in your inbox.'],
];

const faqs = [
  ['Do I still need an email provider?', 'Yes. LeapMailr does not deliver mail itself. It uses your provider accounts, and you pay them directly.'],
  ['When does it switch providers?', 'When the main one refuses the connection, the login or the sender, or answers that it is busy. If a recipient does not exist, it stops, because another provider would not help.'],
  ['Can someone get the same email twice?', 'If a connection drops at the last moment, nobody can know whether the email went out. LeapMailr marks it as unconfirmed and leaves the decision to you.'],
  ['Where is my data?', 'Here, on our server, with your provider logins encrypted. If you run LeapMailr yourself, everything stays in your own database and only you hold the key.'],
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/70">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/"><Image src="/assets/leapmailr.svg" alt="LeapMailr" width={120} height={32} className="h-4 w-auto" /></Link>
          <div className="flex items-center gap-1 sm:gap-3">
            <Button asChild variant="ghost" className="hidden sm:inline-flex"><a href={REPO}>GitHub</a></Button>
            <Button asChild variant="ghost"><Link href="/login">Sign in</Link></Button>
            <Button asChild><Link href="/register">Create account</Link></Button>
          </div>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 lg:grid-cols-[1.1fr_1fr] lg:py-28">
          <div>
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">Your password resets still arrive when your email provider is down</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              LeapMailr sits between your app and your email providers. When one can&apos;t send, it uses the next. Your code doesn&apos;t change.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/register">Create account</Link></Button>
              <Button asChild size="lg" variant="outline"><a href={`${REPO}#run-it`}>Run it yourself</a></Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Open source under the MIT license.</p>
          </div>

          <figure className="rounded-2xl border border-border bg-card p-6">
            <figcaption className="flex items-baseline justify-between gap-4 border-b border-border pb-4">
              <span className="font-semibold">Reset your password</span>
              <span className="text-sm text-primary">Sent</span>
            </figcaption>
            <ol className="mt-2 divide-y divide-border/70">
              {log.map((row) => (
                <li key={row.via} className="grid grid-cols-[5rem_1fr] gap-x-4 py-4 text-sm">
                  <span className="font-mono text-muted-foreground">{row.time}</span>
                  <span>
                    <span className="block font-medium">{row.via}</span>
                    <span className={row.ok ? 'text-primary' : 'text-muted-foreground'}>{row.result}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="border-t border-border pt-4 text-sm text-muted-foreground">Example of an email&apos;s delivery log</p>
          </figure>
        </section>

        <section id="features" className="border-t border-border/70">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <h2 className="max-w-2xl text-3xl font-bold tracking-tight">Built for email that has to arrive</h2>
            <dl className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(([title, text]) => (
                <div key={title}>
                  <dt className="font-semibold">{title}</dt>
                  <dd className="mt-2 leading-relaxed text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="border-t border-border/70">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">One request to send</h2>
              <p className="mt-4 leading-relaxed text-muted-foreground">Use it from any language that can make an HTTP call. Changing or adding a provider happens in the dashboard.</p>
            </div>
            <pre className="overflow-x-auto rounded-2xl border border-border bg-card p-6 text-sm leading-relaxed">{`curl https://your-server/api/v1/email/send \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Idempotency-Key: reset-8841" \\
  -H "Content-Type: application/json" \\
  -d '{
    "template_id": "...",
    "to_email": "asha@example.com",
    "template_params": { "name": "Asha" }
  }'`}</pre>
          </div>
        </section>

        <section id="faq" className="border-t border-border/70">
          <div className="mx-auto max-w-3xl px-6 py-20">
            <h2 className="text-3xl font-bold tracking-tight">Questions</h2>
            <div className="mt-8 divide-y divide-border/70 border-y border-border/70">
              {faqs.map(([question, answer]) => (
                <details key={question} className="py-5">
                  <summary className="cursor-pointer font-medium">{question}</summary>
                  <p className="mt-3 leading-relaxed text-muted-foreground">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
          <Image src="/assets/leapmailr.svg" alt="LeapMailr" width={120} height={32} className="h-3 w-auto" />
          <div className="flex flex-wrap gap-6">
            <a href={REPO} className="hover:text-foreground">GitHub</a>
            <a href={`${REPO}#readme`} className="hover:text-foreground">Documentation</a>
            <a href={`${REPO}/issues`} className="hover:text-foreground">Report a problem</a>
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
