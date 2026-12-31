import Image from 'next/image';
import Link from 'next/link';
import { RelayExample } from '@/components/relay-example';
import { Button } from '@/components/ui/button';

const REPO = 'https://github.com/dhawalhost/leapmailr';

const stops = [
  { time: '09:14:02', title: 'Your app calls the API', detail: 'The email is saved before you get an answer, so a restart does not lose it.', dot: 'border-input bg-card' },
  { time: '09:14:02', title: 'Amazon SES could not take it', detail: 'Connection refused', dot: 'border-destructive bg-card' },
  { time: '09:14:03', title: 'Postmark accepted it as backup', detail: 'Took 0.4 s', dot: 'border-relay bg-relay' },
  { time: '09:14:09', title: 'Delivered to the inbox provider', detail: 'Reported by the provider, if you add its webhook.', dot: 'border-primary bg-primary' },
];

const extras = [
  ['Templates', 'Change the wording of an email in the dashboard without a deploy, and go back to an earlier version when you need to.'],
  ['Forms', 'Paste a few lines of HTML into a static site. Every message is saved in your LeapMailr inbox and emailed to you, so a mail outage never loses one. It can also go to Slack, Discord or your own server.'],
  ['Safe retries', 'Send the same Idempotency-Key twice and your customer still gets one email.'],
  ['Two-step sign-in', 'Protect your account with a code from your phone, also when you sign in with Google.'],
  ['Backups you own', 'Save your providers, templates and forms to your own Google Drive every day, and bring back anything you delete by mistake.'],
  ['Blocked addresses', 'People who unsubscribe and addresses that don’t exist are skipped from then on.'],
];

const faqs = [
  ['Do I still need an email provider?', 'Yes, and two if you want a backup. LeapMailr does not deliver mail itself. It uses your provider accounts, and you pay them directly.'],
  ['When does it switch providers?', 'When one refuses the connection, the login or the sender, or answers that it is busy. If a recipient does not exist, it stops, because another provider would not help.'],
  ['Can someone get the same email twice?', 'If a connection drops at the last moment, nobody can know whether the email went out. LeapMailr marks it as unconfirmed and leaves the decision to you.'],
  ['What does LeapMailr do with my Google account?', 'Nothing unless you connect it. If you sign in with Google, we use your name and email address for your account. If you turn on Drive backups, LeapMailr saves your setup to a folder in your Drive and can only see the files it creates. The privacy policy has the details.'],
  ['Where is my data?', 'Here, on our server, with your provider logins encrypted. If you run LeapMailr yourself, everything stays in your own database and only you hold the key.'],
];

const link = 'rounded hover:text-foreground';

export default function Home() {
  return (
    <>
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="rounded"><Image src="/assets/leapmailr.svg" alt="LeapMailr" width={120} height={16} className="h-4 w-auto" priority /></Link>
        <nav aria-label="Main" className="-mr-4 flex items-center gap-1 sm:mr-0 sm:gap-2">
          <Button asChild variant="ghost" className="hidden sm:inline-flex"><Link href="/docs">Docs</Link></Button>
          <Button asChild variant="ghost" className="hidden sm:inline-flex"><a href={REPO}>GitHub</a></Button>
          <Button asChild variant="ghost"><Link href="/login">Sign in</Link></Button>
          <Button asChild className="hidden sm:inline-flex"><Link href="/register">Create account</Link></Button>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 sm:px-8">
        <section className="pb-20 pt-12 sm:pt-20">
          <h1 className="max-w-[22ch] text-balance text-4xl font-semibold leading-[1.08] sm:text-6xl">When your email provider goes down, your email still goes out</h1>
          <p className="mt-5 max-w-[56ch] text-lg text-muted-foreground sm:text-xl">
            Connect two or more email accounts you already have. If one can&apos;t take an email, LeapMailr hands it to the next and shows you what happened.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/register">Create account</Link></Button>
            <Button asChild size="lg" variant="outline"><a href={`${REPO}#run-it`}>Run it on your own server</a></Button>
          </div>
          <div className="mt-14">
            <RelayExample />
            <p className="mt-3 text-sm text-muted-foreground">The dashboard with sample numbers. Amazon SES failed on two days and Postmark sent those emails.</p>
          </div>
        </section>

        <section className="grid gap-10 border-t py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold leading-tight">Every email keeps its route</h2>
            <p className="mt-4 max-w-[50ch] text-lg text-muted-foreground">When a customer says a password reset never came, open that email and see which providers were tried, when, and what each one answered.</p>
          </div>
          <ol>
            {stops.map((stop, i) => (
              <li key={stop.title} className="relative flex gap-4 pb-6 last:pb-0">
                {i < stops.length - 1 && <span aria-hidden className="absolute bottom-0 left-[7px] top-5 w-0.5 bg-border" />}
                <span aria-hidden className={`relative mt-1 h-4 w-4 shrink-0 rounded-full border-[3px] ${stop.dot}`} />
                <div className="flex-1">
                  <p className="font-medium">{stop.title}</p>
                  <p className="text-muted-foreground">{stop.detail}</p>
                </div>
                <span className="font-narrow tabular-nums text-muted-foreground">{stop.time}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-10 border-t py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold leading-tight">One request from your code</h2>
            <p className="mt-4 max-w-[50ch] text-lg text-muted-foreground">It works from any language that can make an HTTP call. You add or change providers in the dashboard, and your code stays the same.</p>
          </div>
          <pre className="min-w-0 overflow-x-auto rounded-xl border bg-card p-5 text-[13px] leading-relaxed">{`curl https://api.leapmailr.dhawalhost.com/api/v1/email/send \\
  -H "Authorization: Bearer YOUR_KEY" \\
  -H "Idempotency-Key: reset-8841" \\
  -H "Content-Type: application/json" \\
  -d '{
    "template_id": "TEMPLATE_ID",
    "to_email": "asha@example.com",
    "template_params": { "name": "Asha" }
  }'`}</pre>
        </section>

        <section className="border-t py-20">
          <h2 className="text-3xl font-semibold leading-tight">Also in the box</h2>
          <dl className="mt-10 grid gap-x-10 gap-y-8 lg:grid-cols-2">
            {extras.map(([title, text]) => (
              <div key={title}>
                <dt className="text-lg font-semibold">{title}</dt>
                <dd className="mt-1 max-w-[56ch] text-muted-foreground">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="grid gap-10 border-t py-20 lg:grid-cols-2">
          <h2 className="text-3xl font-semibold leading-tight">Questions</h2>
          <div className="divide-y">
            {faqs.map(([question, answer]) => (
              <details key={question} className="py-4 first:pt-1.5">
                <summary className="rounded text-lg font-medium">{question}</summary>
                <p className="mt-2 text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-[15px] text-muted-foreground sm:px-8">
          <p>Open source under the MIT license</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-6">
            <a href={REPO} className={link}>GitHub</a>
            <Link href="/docs" className={link}>Documentation</Link>
            <a href={`${REPO}/issues`} className={link}>Report a problem</a>
            <Link href="/privacy" className={link}>Privacy</Link>
            <Link href="/terms" className={link}>Terms</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
