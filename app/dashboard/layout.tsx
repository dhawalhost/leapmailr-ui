'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useTheme } from 'next-themes';
import { BarChart3, ChevronsUpDown, ClipboardList, FileText, Inbox, LayoutGrid, LogOut, Mail, Menu, Monitor, Moon, Route, Send, Settings, ShieldCheck, Sun, Users, X } from 'lucide-react';
import { ProjectSwitcher } from '@/components/project-switcher';
import { Button } from '@/components/ui/button';
import { VerifyEmailBanner } from '@/components/verify-email-banner';
import { useHydrated } from '@/hooks/use-hydrated';
import { authAPI, endSession } from '@/lib/api';
import { useAttention } from '@/lib/attention';
import { useAuthStore } from '@/lib/store';

const navigation = [
  { name: 'Overview', href: '/dashboard', icon: LayoutGrid },
  { name: 'Inbox', href: '/dashboard/inbox', icon: Inbox },
  { name: 'Emails', href: '/dashboard/emails', icon: Mail },
  { name: 'Providers', href: '/dashboard/services', icon: Route },
  { name: 'Templates', href: '/dashboard/templates', icon: FileText },
  { name: 'Forms', href: '/dashboard/forms', icon: ClipboardList },
  { name: 'Contacts', href: '/dashboard/contacts', icon: Users },
  { name: 'Reports', href: '/dashboard/analytics', icon: BarChart3 },
  { name: 'Settings', href: '/dashboard/settings', icon: Settings },
];

const adminOnly = { name: 'Accounts', href: '/dashboard/accounts', icon: ShieldCheck };

const themes = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Match device', icon: Monitor },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const { theme, setTheme } = useTheme();
  const { alerts, unread, admin } = useAttention();
  const broken = alerts.some((a) => a.kind === 'provider');

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Clear local state even if the remote session is already gone.
    } finally {
      endSession();
      router.push('/login');
    }
  };
  const active = (href: string) => (href === '/dashboard' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));
  const item = 'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[15px] outline-none data-[highlighted]:bg-muted';

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <Link href="/dashboard" onClick={onNavigate} className="flex h-9 items-center rounded-md px-2.5">
        <Image src="/assets/leapmailr.svg" alt="LeapMailr" width={120} height={16} className="h-4 w-auto" priority />
      </Link>
      <ProjectSwitcher />
      <Button asChild>
        <Link href="/dashboard/send" onClick={onNavigate}><Send aria-hidden />Send email</Link>
      </Button>
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {(admin ? [...navigation, adminOnly] : navigation).map(({ name, href, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active(href) ? 'page' : undefined}
            className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[15px] font-medium transition-colors ${active(href) ? 'bg-card text-foreground ring-1 ring-border' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
          >
            <Icon className={`h-[18px] w-[18px] ${active(href) ? 'text-primary' : ''}`} strokeWidth={1.75} aria-hidden />
            {name}
            {name === 'Inbox' && unread > 0 && <span className="ml-auto text-sm font-semibold tabular-nums text-foreground">{unread > 99 ? '99+' : unread}<span className="sr-only"> unread</span></span>}
            {name === 'Providers' && broken && <span className="ml-auto h-2 w-2 rounded-full bg-destructive"><span className="sr-only">Needs attention</span></span>}
          </Link>
        ))}
      </nav>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger className="mt-auto flex items-center gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted">
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-medium leading-tight">{user?.first_name} {user?.last_name}</span>
            <span className="block truncate text-sm text-muted-foreground">{user?.email}</span>
          </span>
          <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content side="top" align="start" sideOffset={6} className="z-50 w-56 rounded-xl border bg-popover p-1.5">
            <DropdownMenu.RadioGroup value={theme} onValueChange={setTheme}>
              {themes.map(({ value, label, icon: Icon }) => (
                <DropdownMenu.RadioItem key={value} value={value} className={`${item} data-[state=checked]:font-semibold data-[state=unchecked]:text-muted-foreground`}>
                  <Icon className="h-4 w-4" aria-hidden />{label}
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
            <DropdownMenu.Separator className="my-1.5 h-px bg-border" />
            <DropdownMenu.Item asChild className={item}><Link href="/privacy">Privacy policy</Link></DropdownMenu.Item>
            <DropdownMenu.Item className={item} onSelect={logout}><LogOut className="h-4 w-4" aria-hidden />Sign out</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [menuOpen, setMenuOpen] = useState(false);
  const hydrated = useHydrated();

  useEffect(() => {
    if (hydrated && !isAuthenticated) router.push('/login');
  }, [isAuthenticated, hydrated, router]);

  // Checked on every page change, and each minute while the tab is visible.
  const refresh = useAttention((state) => state.load);
  const pathname = usePathname();
  useEffect(() => {
    if (!hydrated || !isAuthenticated) return;
    void refresh();
    const timer = setInterval(() => document.visibilityState === 'visible' && void refresh(), 60_000);
    return () => clearInterval(timer);
  }, [hydrated, isAuthenticated, pathname, refresh]);

  if (!hydrated || !isAuthenticated) return null;

  return (
    <div className="min-h-screen lg:pl-60">
      <a href="#content" className="sr-only z-50 rounded-lg bg-card px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r lg:block"><Sidebar /></aside>

      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background px-4 lg:hidden">
          <Link href="/dashboard"><Image src="/assets/leapmailr.svg" alt="LeapMailr" width={120} height={16} className="h-3.5 w-auto" /></Link>
          <Dialog.Trigger asChild><Button variant="ghost" size="icon" aria-label="Open menu"><Menu /></Button></Dialog.Trigger>
        </header>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 lg:hidden" />
          <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-72 border-r bg-background lg:hidden">
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <Dialog.Close asChild><Button variant="ghost" size="icon" className="absolute right-3 top-3" aria-label="Close menu"><X /></Button></Dialog.Close>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <main id="content" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <VerifyEmailBanner />
        {children}
      </main>
    </div>
  );
}
