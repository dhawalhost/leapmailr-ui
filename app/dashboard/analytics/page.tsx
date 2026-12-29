'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Empty, Loading, PageHeader, Segmented } from '@/components/page';
import { dayLabel, lastDays } from '@/components/relay-board';
import { Button } from '@/components/ui/button';
import { analyticsAPI, getAPIErrorMessage } from '@/lib/api';
import { percent, periods, type Overview } from '@/lib/overview';

// Quotes text and stops spreadsheets from running a name as a formula.
const csvCell = (value: string | number) =>
  typeof value === 'number' ? String(value) : `"${(/^[=+\-@]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

function DailyChart({ report }: { report: Overview }) {
  const [active, setActive] = useState<string | null>(null);
  const by = new Map(report.daily.map((d) => [d.day, d]));
  const days = lastDays(report.days);
  const max = Math.max(1, ...report.daily.map((d) => d.sent));
  const step = Math.max(1, Math.ceil(days.length / 6));
  const now = active ? by.get(active) : null;

  return (
    <figure className="rounded-xl border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Sent and opened each day</h2>
        <p className="text-sm text-muted-foreground">
          {active ? `${dayLabel(active)}: ${(now?.sent ?? 0).toLocaleString()} sent, ${(now?.opened ?? 0).toLocaleString()} opened` : `Busiest day: ${max.toLocaleString()} sent`}
        </p>
      </div>
      <div className="flex h-48 items-end border-b border-input" onMouseLeave={() => setActive(null)} aria-hidden>
        {days.map((day) => {
          const d = by.get(day);
          return (
            <div key={day} onMouseEnter={() => setActive(day)} className={`relative flex h-full flex-1 items-end px-px sm:px-[1.5px] ${active === day ? 'bg-muted' : ''}`}>
              <div className="relative w-full overflow-hidden rounded-t-sm bg-primary/25" style={{ height: d?.sent ? `max(3px, ${(d.sent / max) * 100}%)` : 0 }}>
                <div className="absolute inset-x-0 bottom-0 bg-primary" style={{ height: `${d?.sent ? (d.opened / d.sent) * 100 : 0}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex font-narrow text-sm text-muted-foreground" aria-hidden>
        {days.map((day, i) => <span key={day} className="w-0 flex-1 whitespace-nowrap">{i % step === 0 && i < days.length - 2 ? dayLabel(day) : ''}</span>)}
      </div>
      <figcaption className="mt-4 flex gap-5 border-t pt-3 text-sm text-muted-foreground">
        <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-primary/25" />Sent</span>
        <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-sm bg-primary" />Opened</span>
      </figcaption>
      <table className="sr-only">
        <caption>Emails sent and opened each day</caption>
        <tbody>{report.daily.map((d) => <tr key={d.day}><th>{dayLabel(d.day)}</th><td>{d.sent} sent</td><td>{d.opened} opened</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

export default function ReportsPage() {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    analyticsAPI.getOverview(days)
      .then((res) => {
        if (!current) return;
        setReport(res.data.data);
        setError('');
      })
      .catch((err) => current && setError(getAPIErrorMessage(err, 'The report could not be loaded.')));
    return () => {
      current = false;
    };
  }, [days]);

  const download = () => {
    if (!report) return;
    const rows = [
      ['Day', 'Sent', 'Delivered', 'Opened', 'Clicked', 'Not delivered'],
      ...report.daily.map((d) => [d.day, d.sent, d.delivered, d.opened, d.clicked, d.failed]),
      [],
      ['Template', 'Sent', 'Opened', 'Clicked'],
      ...report.templates.map((t) => [t.name, t.sent, t.opened, t.clicked]),
    ];
    const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `leapmailr-${report.days}-days.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader title="Reports">
        <Segmented label="Period" value={days} options={periods} onChange={setDays} />
        <Button variant="outline" onClick={download} disabled={!report?.totals.total}><Download aria-hidden />Download CSV</Button>
      </PageHeader>
      {error ? <p role="alert" className="py-12 text-center text-destructive">{error}</p>
        : !report ? <Loading label="Loading report" />
        : report.totals.total === 0 ? <Empty title="Nothing sent in this period">Choose a longer period, or send an email first.</Empty>
        : (
          <div className="space-y-8">
            <DailyChart report={report} />
            <section>
              <h2 className="mb-3 text-lg font-semibold">Templates</h2>
              <div className="overflow-x-auto rounded-xl border bg-card">
                <table className="w-full min-w-[34rem] text-[15px]">
                  <thead className="border-b text-left text-sm text-muted-foreground">
                    <tr><th className="px-4 py-2.5 font-medium">Name</th><th className="px-4 py-2.5 text-right font-medium">Sent</th><th className="w-56 px-4 py-2.5 font-medium">Opened</th><th className="px-4 py-2.5 text-right font-medium">Clicked</th></tr>
                  </thead>
                  <tbody className="divide-y">
                    {report.templates.map((t) => (
                      <tr key={t.template_id}>
                        <td className="px-4 py-3 font-medium">{t.name}</td>
                        <td className="px-4 py-3 text-right">{t.sent.toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <span className="flex items-center gap-3"><span className="w-10 text-right">{percent(t.opened, t.sent)}</span><span aria-hidden className="h-1.5 flex-1 rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: percent(t.opened, t.sent) }} /></span></span>
                        </td>
                        <td className="px-4 py-3 text-right">{percent(t.clicked, t.sent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 max-w-[70ch] text-sm text-muted-foreground">Some mail apps load images automatically and others block them, so treat opens as an estimate.</p>
            </section>
          </div>
        )}
    </>
  );
}
