import type { Metadata } from 'next';
import { LegalPage, type Section } from '@/components/legal-page';

export const metadata: Metadata = {
  title: 'Privacy policy | LeapMailr',
  description: 'What LeapMailr stores, why, and how to have it deleted.',
};

const sections: Section[] = [
  {
    title: 'What we store',
    body: [
      [
        'Your account: name, email address and a hash of your password. We cannot read the password itself.',
        'If you use Google to sign in: your name, email address, whether Google has verified it, and the ID of your Google account.',
        'What you add: templates, contacts, forms and the login details for your email providers. Provider logins are encrypted.',
        'Email records: sender, recipient, subject, status, times, and each delivery attempt with any error from the provider.',
        'Email content: encrypted while an email waits to be sent, and deleted from the queue once it is sent, fails or is cancelled. Templates stay until you delete them.',
        'Security records and server logs: IP address, browser, time and page of requests, sign-ins and other account actions.',
        'Opens and clicks: HTML emails carry a small invisible image and tracked links. We record when an email is opened or a link is clicked, with the IP address and the mail app or browser used. The sender can see this activity.',
      ],
    ],
  },
  {
    title: 'Why we use it',
    body: ['We use this data to run the service, keep accounts safe, stop abuse and fix problems. We do not sell it, use it for advertising or use it to train AI models.'],
  },
  {
    title: 'Data about your recipients',
    body: ['If you use LeapMailr to email other people, you decide whose data goes in and why. We handle it only to provide the service to you. If you received an email sent through LeapMailr and want your data removed, please contact the sender, or write to us and we will pass it on.'],
  },
  {
    title: 'Who else handles it',
    body: [
      [
        'The email providers you connect receive the emails you send through them.',
        'Our hosting provider runs the server and database.',
        'Cloudflare carries traffic to this website.',
        'Google Drive holds copies of our database backups in an account we control.',
        'If you turn on CAPTCHA for a form, the CAPTCHA provider you pick checks its visitors.',
      ],
      'We may also share data if the law requires it. These companies may store data outside your country.',
    ],
  },
  {
    title: 'Google user data',
    body: [
      'Using Google with LeapMailr is optional. We ask for each of these only when you choose it:',
      [
        'Sign in with Google: we receive your name, email address, whether the address is verified, and your Google account ID. We use them to create your account and to recognize you when you sign in.',
        'Google Drive backups: we receive the email address of the Google account, to show you which one is connected, and access to the files LeapMailr creates in that Drive (the drive.file permission). We cannot see your other files. We use this access only to save, list, restore and delete your own LeapMailr backups. A backup holds your projects, email providers, templates, forms, auto-replies and CAPTCHA settings.',
      ],
      'We keep your Google account ID while Google is linked, and an encrypted access token while Drive is connected. We never see your Google password. We do not sell Google user data, use it for advertising, use it to train AI models, or let people read it, and we pass it to nobody except our hosting provider, which stores it for us, or where the law requires it.',
      'You can unlink Google and disconnect Drive in Settings at any time, which deletes the Google ID or the token from our database. You can also remove LeapMailr at myaccount.google.com/connections. Backups in your Drive stay yours until you delete them.',
      'LeapMailr\'s use and transfer of information received from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements.',
      'Separately, we save copies of the whole LeapMailr database to a Google Drive account that we own.',
    ],
  },
  {
    title: 'Cookies',
    body: ['We use cookies and browser storage to keep you signed in and to protect forms from misuse. This website has no advertising or analytics cookies.'],
  },
  {
    title: 'How long we keep it',
    body: ['We keep account data while your account is open. You can delete templates, contacts, forms and provider logins in the dashboard. To have your whole account deleted, write to us from its email address. Deleted data can remain in backups for up to 60 days.'],
  },
  {
    title: 'Security',
    body: ['Connections use HTTPS, provider logins are encrypted, and passwords and secret API keys are stored only as hashes. No service can promise perfect security. If a breach affects your data, we will tell you.'],
  },
  {
    title: 'Your choices',
    body: ['You can ask for a copy of your data, a correction or deletion. Depending on where you live, you may have other rights under your local law, including the right to complain to a regulator.'],
  },
  {
    title: 'Changes',
    body: ['If this policy changes, we will update the date at the top. We will email account holders about changes that matter.'],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="29 December 2026"
      intro="This policy covers the LeapMailr service at leapmailr.dhawalhost.com, run by Dhawal Dyavanpalli. If someone else hosts their own copy of LeapMailr, their policy applies there instead."
      sections={sections}
    />
  );
}
