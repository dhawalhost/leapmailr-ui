import type { Metadata } from 'next';
import { LegalPage, type Section } from '@/components/legal-page';

export const metadata: Metadata = {
  title: 'Privacy policy | LeapMailr',
  description: 'What data LeapMailr collects, how it is used, stored and shared, and how to have it deleted.',
};

const link = (href: string, label: string) => <a href={href} className="text-primary hover:underline">{label}</a>;

const sections: Section[] = [
  {
    title: 'Information we collect',
    body: [
      { heading: 'Information you give us' },
      [
        'Your account: name, email address and password. We store only a hash of the password, so we cannot read it.',
        'What you add: projects, templates, contacts, forms, auto-replies, CAPTCHA settings and the login details for your email providers.',
        'The emails you send: sender, recipient, subject and content.',
        'Messages that visitors send through your forms, including any details they type in.',
      ],
      { heading: 'Information from Google' },
      'If you choose to use Google with LeapMailr, we receive some information from your Google Account. The section "Google user data" below lists all of it.',
      { heading: 'Information collected automatically' },
      [
        'Security records and server logs: IP address, browser, and the time and page of requests, sign-ins and other account actions.',
        'Delivery records: the status, times and provider of each email, and any error the provider returned.',
        'Opens and clicks: HTML emails carry a small invisible image and tracked links. We record when an email is opened or a link is clicked, with the IP address and the mail app or browser used. The sender can see this activity.',
      ],
    ],
  },
  {
    title: 'How we use information',
    body: [
      [
        'To create your account, sign you in and keep the account secure.',
        'To send your emails through the providers you connect, retry failed ones and show you what happened to each.',
        'To run your templates, forms, contacts, auto-replies and backups.',
        'To warn you when a provider or form stops delivering.',
        'To send you emails about your account, such as confirming your address or resetting your password.',
        'To stop abuse, find faults and fix them. We count how many of your emails were sent, bounced or were reported as spam, and pause sending from an account when too many are.',
        'To answer you when you write to us.',
      ],
      'We do not sell personal data, use it for advertising or use it to train AI models.',
    ],
  },
  {
    title: 'Google user data',
    body: [
      'Using Google with LeapMailr is optional. You can create an account with an email address and password instead. LeapMailr asks for Google data only when you choose one of the features below, and only for what that feature needs.',
      { heading: 'Google data we access' },
      [
        `Continue with Google (openid, email and profile permissions): your Google Account ID, your email address, whether Google has verified that address, your name and, for work accounts, your organization's domain. Google may also include your profile picture. We do not save the domain or the picture.`,
        'Google Drive backups (openid, email and drive.file permissions): the email address of the Google Account you connect, and only the files and folder that LeapMailr itself creates in that Drive. LeapMailr cannot see, open or change any other file in your Drive.',
        'Sending with Gmail (openid, email, profile and gmail.send permissions): the email address and name of the Google Account you connect, and permission to send email from it. This permission does not let LeapMailr read, search or delete anything in your mailbox.',
      ],
      { heading: 'How we use Google data' },
      [
        'Your Google Account ID, email address and name are used to create your LeapMailr account, to recognize you when you sign in, and to link Google to an account you already have.',
        'The email address of a connected Drive is shown to you in Settings, so you can see which Google Account holds your backups.',
        'Drive access is used only to create the "LeapMailr backups" folder, save your backups there, list them, restore the one you pick, and delete backups older than the newest 14.',
        'Gmail access is used only to send the emails that you, your code or your forms ask LeapMailr to send from that address.',
      ],
      'We do not use Google user data for anything else. We do not use it for advertising, for profiling, to decide on credit or lending, or to develop or train AI or machine learning models.',
      { heading: 'How we store and protect Google data' },
      [
        'Your name, email address and Google Account ID are stored in the LeapMailr database with the rest of your account.',
        'If you connect Drive or Gmail, we store the token that lets us save backups or send. It is encrypted with AES-256 before it is saved. We do not keep a token when you only sign in with Google.',
        'We never see or store your Google password.',
        'Data travels between LeapMailr, Google and your browser over encrypted HTTPS connections.',
      ],
      { heading: 'Who we share Google data with' },
      'We do not sell Google user data, and we do not give it to advertisers, data brokers or anyone else for their own use. It is handled only by the following:',
      [
        'Our hosting provider, which runs the server and database for us.',
        'Google Drive, where we keep backup copies of the whole LeapMailr database in an account that only we control. These copies include the account details listed above, and the Drive and Gmail tokens only in their encrypted form.',
        'Authorities, if the law requires us to hand data over.',
      ],
      'No person at LeapMailr reads your Google user data unless you ask us to for support, it is needed to investigate abuse or a security problem, or the law requires it.',
      { heading: 'How long we keep Google data, and how to delete it' },
      [
        'We keep your Google Account ID until you unlink Google, the Drive token until you disconnect Drive, and the Gmail token until you delete Gmail under Providers. You can do this at any time. They are then deleted from our database, and we ask Google to cancel the access once you have disconnected both.',
        'Your name and email address stay with your LeapMailr account until you delete the account, which you can do in Settings.',
        'Deleted data can remain in our own database backups for up to 60 days.',
        'Backups saved in your Drive belong to you. They stay there until you delete them, or until LeapMailr replaces them with newer ones while Drive is connected.',
      ],
      { text: <>You can also remove LeapMailr&apos;s access from your Google Account at {link('https://myaccount.google.com/connections', 'myaccount.google.com/connections')}.</> },
      { heading: 'Limited Use' },
      { text: <>LeapMailr&apos;s use and transfer to any other app of information received from Google APIs will adhere to the {link('https://developers.google.com/terms/api-services-user-data-policy', 'Google API Services User Data Policy')}, including the Limited Use requirements.</> },
    ],
  },
  {
    title: 'How we share information',
    body: [
      'We share personal data only with the services that LeapMailr needs to work:',
      [
        'The email providers you connect receive the emails you send through them.',
        'Our hosting provider runs the server and database.',
        'Cloudflare carries traffic to this website, and receives the emails that people send back when you reply to a form message.',
        'Google Drive holds copies of our database backups in an account we control.',
        'If you add a domain to send from, we look up its public DNS records to check that it is yours.',
        'If you connect Slack, Discord or another web address to a form, we send that form\'s messages there.',
        'If you turn on CAPTCHA for a form, the CAPTCHA provider you pick checks its visitors.',
      ],
      'We may also share data if the law requires it. These companies may store data outside your country.',
    ],
  },
  {
    title: 'Data about your recipients',
    body: ['If you use LeapMailr to email other people, you decide whose data goes in and why. We handle it only to provide the service to you. If you received an email sent through LeapMailr and want your data removed, please contact the sender, or write to us and we will pass it on.'],
  },
  {
    title: 'Cookies and browser storage',
    body: ['We use cookies and browser storage to keep you signed in and to protect forms from misuse. This website has no advertising or analytics cookies.'],
  },
  {
    title: 'How long we keep data',
    body: [
      [
        'Account data, templates, contacts, forms and provider logins stay while your account is open. You can delete templates, contacts, forms and provider logins in the dashboard at any time.',
        'Messages sent through a form, and the replies that follow, stay in the inbox of the account that owns the form for one year, unless its owner picks another period or deletes them. Messages marked as spam are deleted after 30 days. Files that people attach are deleted with their message.',
        'The content of an email is encrypted while it waits to be sent, and deleted from the queue once it is sent, fails or is cancelled.',
        'You can delete your whole account in Settings, under Password and sign-in. Everything in it is deleted straight away. If you can no longer sign in, write to us from its email address.',
        'Deleted data can remain in backups for up to 60 days.',
      ],
    ],
  },
  {
    title: 'Security',
    body: ['Connections use HTTPS. Provider logins and Google tokens are encrypted, and passwords and secret API keys are stored only as hashes. No service can promise perfect security. If a breach affects your data, we will tell you.'],
  },
  {
    title: 'Your choices and rights',
    body: ['You can ask for a copy of your data, a correction or deletion. You can use LeapMailr without Google, and unlink Google or disconnect Drive whenever you like. Depending on where you live, you may have other rights under your local law, including the right to complain to a regulator.'],
  },
  {
    title: 'Children',
    body: ['LeapMailr is not meant for children, and we do not knowingly collect their data. If you think a child has created an account, please write to us and we will delete it.'],
  },
  {
    title: 'Changes',
    body: ['If this policy changes, we will update the date at the top. We will email account holders about changes that matter. If we ever want to use Google user data in a new way, we will ask for your consent first.'],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated="31 December 2026"
      intro="LeapMailr is a service for sending email from your apps and websites through the email providers you already use. This policy explains what data the service at leapmailr.dhawalhost.com collects, how we use, store and share it, and how you can delete it. LeapMailr is run by Dhawal Dyavanpalli. If someone else hosts their own copy of LeapMailr, their policy applies there instead."
      sections={sections}
    />
  );
}
