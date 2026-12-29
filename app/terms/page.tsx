import type { Metadata } from 'next';
import { LegalPage, type Section } from '@/components/legal-page';

export const metadata: Metadata = {
  title: 'Terms of service | LeapMailr',
  description: 'The rules for using the hosted LeapMailr service.',
};

const sections: Section[] = [
  {
    title: 'The service',
    body: ['LeapMailr sends email through provider accounts that you connect. It is not an email provider, and your agreement with each provider still applies, including its prices and limits.'],
  },
  {
    title: 'Your account',
    body: ['You must be able to enter a binding contract, give a working email address, and keep your password and API keys private. You are responsible for what happens through your account. Tell us quickly if you think someone else is using it.'],
  },
  {
    title: 'What you must not do',
    body: [
      [
        'Send spam, or email people without the permission the law requires.',
        'Send phishing, malware, or anything illegal, or pretend to be someone else.',
        'Remove a required unsubscribe link, or email people who have unsubscribed.',
        'Upload data that you have no right to use.',
        'Attack or overload the service, or try to reach other accounts.',
      ],
      'We may limit or suspend an account that breaks these rules or puts others at risk. Unless it is urgent or the law prevents it, we will tell you first.',
    ],
  },
  {
    title: 'Your content',
    body: ['Your templates, contacts and emails stay yours. You allow us to store and process them only to run the service. You are responsible for having the right to use them.', 'LeapMailr records opens and clicks for HTML emails. Tell your recipients about this where the law requires it.'],
  },
  {
    title: 'Open source',
    body: ['The LeapMailr code is public and has its own licenses, found in each repository. Those licenses cover the code. These terms cover this hosted service.'],
  },
  {
    title: 'Price',
    body: ['The hosted service is currently free. If we add paid plans, you will not be charged unless you choose one.'],
  },
  {
    title: 'No guarantee',
    body: ['The service is offered as it is, without a promise that it will always be available, free of errors, or that every email will arrive. Keep your own copy of anything important.'],
  },
  {
    title: 'Limits on liability',
    body: ['As far as the law allows, we are not liable for indirect losses such as lost profit, lost data or lost business that come from using the service. Nothing here removes rights or liability that the law does not allow us to limit.'],
  },
  {
    title: 'Ending',
    body: ['You can stop using LeapMailr at any time and ask us to delete your account. We may close the service, and will give reasonable notice where we can so that you can move your data.'],
  },
  {
    title: 'Law and changes',
    body: ['These terms follow the laws of India, without taking away consumer rights you have where you live. If we make a change that matters, we will update the date at the top and email account holders before it applies.'],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      updated="29 December 2026"
      intro="These terms are an agreement between you and Dhawal Dyavanpalli, who runs LeapMailr at leapmailr.dhawalhost.com. By creating an account, you accept them."
      sections={sections}
    />
  );
}
