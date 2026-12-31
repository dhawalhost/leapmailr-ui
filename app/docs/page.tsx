import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Code } from '@/components/code';
import { Button } from '@/components/ui/button';
import { groups, type Call, type Field } from '@/lib/api-docs';

export const metadata: Metadata = {
  title: 'Documentation - LeapMailr',
  description: 'Send emails and receive form messages from your own code.',
};

const API = 'https://api.leapmailr.dhawalhost.com/api/v1';

const install = { 'Install the package': 'npm install leapmailr' };

const first = {
  JavaScript: `import { LeapMailr } from 'leapmailr';

const mail = new LeapMailr(process.env.LEAPMAILR_KEY);

await mail.send({
  to: 'customer@example.com',
  template: 'TEMPLATE_ID',
  data: { name: 'Asha' },
  idempotencyKey: 'order-1234',
});`,
  curl: `curl ${API}/email/send \\
  -H "Authorization: Bearer YOUR_KEY" \\
  -H "Idempotency-Key: order-1234" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to_email": "customer@example.com",
    "template_id": "TEMPLATE_ID",
    "template_params": { "name": "Asha" }
  }'`,
};

const own = {
  JavaScript: `await mail.send({
  to: 'customer@example.com',
  subject: 'Your order',
  html: '<p>It is on its way.</p>',
});`,
  curl: `curl ${API}/email/send \\
  -H "Authorization: Bearer YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "to_email": "customer@example.com",
    "subject": "Your order",
    "html": "<p>It is on its way.</p>"
  }'`,
};

const form = {
  HTML: `<form action="${API}/f/FORM_KEY" method="post">
  <input type="email" name="email" required>
  <textarea name="message" required></textarea>
  <input name="_gotcha" style="display:none"
         tabindex="-1" autocomplete="off">
  <button>Send</button>
</form>`,
  JavaScript: `import { submitForm } from 'leapmailr';

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await submitForm('FORM_KEY', form);
});`,
};

const statuses = [
  ['queued, scheduled', 'Waiting to be sent.'],
  ['sending, retrying', 'Being sent, or waiting to try again.'],
  ['sent', 'A provider accepted it.'],
  ['delivered, opened, clicked', 'Reported later, if you add the provider’s webhook or turn on tracking.'],
  ['bounced', 'The address doesn’t work. LeapMailr won’t send to it again.'],
  ['failed', 'Refused, or tried for about five hours. error_message says why.'],
  ['unconfirmed', 'The connection dropped at the last moment. It isn’t sent again, because it may have arrived.'],
  ['canceled', 'Stopped before it was sent.'],
];

const errors = [
  ['400', 'Something in the request is wrong. error says what.'],
  ['401', 'The API key is missing, wrong or turned off.'],
  ['403', 'The key can only send, or sending is paused for the account.'],
  ['404', 'It doesn’t exist, or belongs to another account.'],
  ['429', 'Too many requests in a minute, or no emails left for the next 24 hours.'],
  ['500', 'Our fault. Try again with the same Idempotency-Key.'],
];

const guide = [['start', 'Get started'], ['own-content', 'Send your own HTML'], ['web-forms', 'Forms on your site'], ['statuses', 'What a status means'], ['errors', 'Errors and limits']];

const prose = 'mt-3 max-w-[60ch] leading-relaxed text-muted-foreground';
const mono = 'font-mono text-[0.88em]';

function Guide({ id, title, children, side }: { id: string; title: string; children: React.ReactNode; side?: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t py-12 first:border-0 first:pt-0">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <div className={side ? 'grid gap-6 xl:grid-cols-2 xl:gap-10' : ''}>
        <div>{children}</div>
        {side && <div className="min-w-0 space-y-4 xl:mt-3">{side}</div>}
      </div>
    </section>
  );
}

function Rows({ rows }: { rows: string[][] }) {
  return (
    <dl className="mt-5 divide-y border-y">
      {rows.map(([name, text]) => (
        <div key={name} className="grid gap-x-6 py-2.5 sm:grid-cols-[13rem_1fr]">
          <dt className={mono}>{name}</dt>
          <dd className="text-[15px] text-muted-foreground">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

function Fields({ title, fields }: { title: string; fields: Field[] }) {
  if (fields.length === 0) return null;
  return (
    <div className="mt-6">
      <h4 className="text-sm font-semibold">{title}</h4>
      <ul className="mt-2 divide-y border-y">
        {fields.map((f) => (
          <li key={f.name} className="py-2.5 text-[15px]">
            <p className="flex flex-wrap items-baseline gap-x-2.5">
              <span className={`break-all font-medium ${mono}`}>{f.name}</span>
              <span className="text-sm text-muted-foreground">{f.type}{f.required && ', required'}</span>
            </p>
            {f.description && <p className="mt-0.5 text-muted-foreground">{f.description}</p>}
            {f.children && (
              <ul className="mt-2 space-y-1.5 border-l pl-4">
                {f.children.map((c) => (
                  <li key={c.name}><span className={mono}>{c.name}</span> <span className="text-sm text-muted-foreground">{c.type}{c.required && ', required'}{c.description && `. ${c.description}`}</span></li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

const keyNote = { none: 'Needs no API key.', send: '', full: 'Needs a key with full access.' };

function CallView({ call }: { call: Call }) {
  return (
    <section id={call.id} className="scroll-mt-20 border-t py-10">
      <h3 className="text-xl font-semibold">{call.summary}</h3>
      <p className={`mt-1.5 break-all ${mono}`}><span className="font-semibold text-primary">{call.method}</span> {call.path}</p>
      <div className="grid gap-6 xl:grid-cols-2 xl:gap-10">
        <div className="min-w-0">
          <p className={prose}>{[call.description, keyNote[call.key]].filter(Boolean).join(' ')}</p>
          <Fields title="Parameters" fields={call.parameters} />
          <Fields title="Body" fields={call.body} />
        </div>
        <div className="min-w-0 space-y-4 xl:mt-3">
          {call.request && <Code samples={{ Body: call.request }} />}
          {call.answer ? <Code samples={{ [`Answer, ${call.answerStatus}`]: call.answer }} /> : <p className="text-[15px] text-muted-foreground">Answers {call.answerStatus} with no body.</p>}
        </div>
      </div>
    </section>
  );
}

const sideLink = 'block rounded-md px-2.5 py-1 text-[15px] text-muted-foreground hover:bg-muted hover:text-foreground';

function Contents() {
  return (
    <>
      <p className="px-2.5 pb-1.5 text-sm font-semibold">Guide</p>
      {guide.map(([id, name]) => <a key={id} href={`#${id}`} className={sideLink}>{name}</a>)}
      {groups.map((g) => (
        <div key={g.id} className="pt-5">
          <p className="px-2.5 pb-1.5 text-sm font-semibold">{g.name}</p>
          {g.calls.map((c) => <a key={c.id} href={`#${c.id}`} className={sideLink}>{c.summary}</a>)}
        </div>
      ))}
    </>
  );
}

export default function DocsPage() {
  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-5 sm:px-8">
          <Link href="/" className="rounded"><Image src="/assets/leapmailr.svg" alt="LeapMailr" width={120} height={16} className="h-4 w-auto" priority /></Link>
          <span className="text-muted-foreground">Documentation</span>
          <Button asChild variant="ghost" className="-mr-4 ml-auto"><Link href="/dashboard">Dashboard</Link></Button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:grid lg:grid-cols-[13rem_1fr] lg:gap-12">
        <nav aria-label="Contents" className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] overflow-y-auto py-8 lg:-ml-2.5 lg:block"><Contents /></nav>

        <main className="min-w-0 py-10">
          <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">Send emails from your code</h1>
          <p className="mb-10 mt-3 max-w-[60ch] text-lg text-muted-foreground">One request puts an email on the queue. LeapMailr sends it through your providers and keeps trying if they are down.</p>

          <details className="mb-10 rounded-xl border bg-card px-4 py-3 lg:hidden">
            <summary className="rounded font-medium">Contents</summary>
            <nav aria-label="Contents" className="-mx-2.5 mt-3"><Contents /></nav>
          </details>

          <Guide id="start" title="Get started" side={<><Code samples={first} /><Code samples={install} /></>}>
            <ol className="mt-3 max-w-[60ch] list-decimal space-y-2 pl-5 leading-relaxed text-muted-foreground marker:text-foreground">
              <li>Add a provider and a template in the <Link href="/dashboard" className="rounded font-medium text-primary hover:underline">dashboard</Link>.</li>
              <li>Under Settings, API keys, create a key. “Send email only” is enough for most servers.</li>
              <li>Send the key in the Authorization header. Keep it on your server, because anyone who has it can send as you.</li>
            </ol>
            <p className={prose}>Give each email an idempotency key, such as an order number. If a request fails and you repeat it with the same key, your customer still gets one email.</p>
            <p className={prose}>All addresses on this page start with <span className={`break-all text-foreground ${mono}`}>{API}</span>. If you run LeapMailr yourself, use your own server. There is also a <a href={`${API}/openapi.json`} className="rounded font-medium text-primary hover:underline">description in the OpenAPI format</a> for tools that read it.</p>
          </Guide>

          <Guide id="own-content" title="Send your own HTML" side={<Code samples={own} />}>
            <p className={prose}>If your code already builds its emails, leave out the template and give a subject with HTML, plain text or both. It is sent exactly as you wrote it.</p>
          </Guide>

          <Guide id="web-forms" title="Forms on your site" side={<Code samples={form} />}>
            <p className={prose}>Create a form in the dashboard and use its key. The key is safe in a web page, because all it can do is send you a message through that form.</p>
            <p className={prose}>To receive files, turn that on for the form and copy its HTML again. People can attach pictures, documents, audio and video, up to 10 MB in a message.</p>
            <p className={prose}>Every message is saved in your inbox before it is emailed to you. The hidden field stops simple bots, and you can add a CAPTCHA for the rest.</p>
          </Guide>

          <Guide id="statuses" title="What a status means"><Rows rows={statuses} /></Guide>

          <Guide id="errors" title="Errors and limits">
            <p className={prose}>An answer that isn’t 2xx has an <span className={`text-foreground ${mono}`}>error</span> you can read.</p>
            <Rows rows={errors} />
            <p className={prose}>Each key has its own limit of requests a minute, which you set when you create it. A new account can send 100 emails in 24 hours. The limit grows as your emails arrive without problems, and your overview shows where you are.</p>
          </Guide>

          {groups.map((g) => (
            <section key={g.id} aria-labelledby={g.id}>
              <div className="border-t pb-8 pt-12">
                <h2 id={g.id} className="scroll-mt-20 text-2xl font-semibold">{g.name}</h2>
                {g.description && <p className={prose}>{g.description}</p>}
              </div>
              {g.calls.map((c) => <CallView key={c.id} call={c} />)}
            </section>
          ))}
        </main>
      </div>
    </>
  );
}
