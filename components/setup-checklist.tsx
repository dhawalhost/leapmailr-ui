import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';

export interface SetupSteps {
  service: boolean;
  sender: boolean;
  template: boolean;
  sent: boolean;
  api_key: boolean;
}

const steps: { key: keyof SetupSteps; title: string; detail: string; href: string }[] = [
  { key: 'service', title: 'Connect an email provider', detail: 'SendGrid, SES, Gmail or any SMTP server', href: '/dashboard/services' },
  { key: 'sender', title: 'Verify your domain', detail: 'Add one DNS record to show that it is yours', href: '/dashboard/settings/domains' },
  { key: 'template', title: 'Create a template', detail: 'Start from a built-in one or write your own', href: '/dashboard/templates' },
  { key: 'sent', title: 'Send a test email', detail: 'Send it to yourself first', href: '/dashboard/send' },
  { key: 'api_key', title: 'Create an API key', detail: 'Then send from your own code', href: '/dashboard/settings/api-keys' },
];

/** Shows what is left to set up, and disappears once everything is done. */
export function SetupChecklist({ setup }: { setup: SetupSteps }) {
  const done = steps.filter((s) => setup[s.key]).length;
  if (done === steps.length) return null;
  const next = steps.find((s) => !setup[s.key]);

  return (
    <section aria-labelledby="setup" className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="setup" className="text-lg font-semibold">Finish setting up</h2>
        <p className="text-sm text-muted-foreground">{done} of {steps.length} done</p>
      </div>
      <ol className="mt-4 divide-y divide-border">
        {steps.map((step, i) => {
          const complete = setup[step.key];
          return (
            <li key={step.key}>
              <Link href={step.href} className="group flex items-center gap-4 py-3">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ${complete ? 'bg-primary text-primary-foreground' : 'border border-border text-muted-foreground'}`}>
                  {complete ? <Check className="h-4 w-4" aria-label="Done" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block font-medium ${complete ? 'text-muted-foreground' : ''}`}>{step.title}</span>
                  {!complete && <span className="block text-sm text-muted-foreground">{step.detail}</span>}
                </span>
                {step === next && <ArrowRight className="h-4 w-4 text-primary" aria-hidden />}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
