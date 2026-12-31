'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [
  ['Brand assets', '/dashboard/settings/brand'],
  ['Domains', '/dashboard/settings/domains'],
  ['API keys', '/dashboard/settings/api-keys'],
  ['Alerts', '/dashboard/settings/alerts'],
  ['Blocked addresses', '/dashboard/settings/suppressions'],
  ['Auto-replies', '/dashboard/settings/auto-reply'],
  ['Backups', '/dashboard/settings/backups'],
  ['CAPTCHA', '/dashboard/settings/captcha'],
  ['Password and sign-in', '/dashboard/settings/security'],
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <nav aria-label="Settings" className="-mx-4 mb-8 overflow-x-auto border-b px-4 sm:mx-0 sm:px-0">
        <ul className="flex gap-6">
          {tabs.map(([name, href]) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={pathname === href ? 'page' : undefined}
                className={`-mb-px block whitespace-nowrap border-b-2 pb-3 pt-1 text-[15px] font-medium transition-colors ${pathname === href ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </>
  );
}
