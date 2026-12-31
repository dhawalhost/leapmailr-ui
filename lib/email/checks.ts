import type { Needs } from '@/lib/template-variables';

export interface Finding { serious: boolean; text: string }

const list = (items: string[]) => (items.length > 2 ? `${items.slice(0, 2).join(', ')} and ${items.length - 2} more` : items.join(' and '));

/** Looks for things that go wrong in real inboxes. `html` is the finished email. */
export function check({ subject, source, html, text, needs }: { subject: string; source: string; html: string; text: string; needs: Needs }): Finding[] {
  const out: Finding[] = [];
  const say = (serious: boolean, message: string) => out.push({ serious, text: message });
  const page = new DOMParser().parseFromString(html, 'text/html');

  const links = [...page.querySelectorAll('a')];
  const broken = links.filter((a) => !/^(https?:\/\/[^/\s]+\.?|mailto:.+|tel:.+|\[)/i.test(a.getAttribute('href')?.trim() ?? '') || a.getAttribute('href') === 'https://');
  if (broken.length) say(true, `${broken.length === 1 ? 'A link goes' : `${broken.length} links go`} nowhere: ${list(broken.map((a) => `“${a.textContent?.trim().slice(0, 40) || 'a picture'}”`))}`);

  const pictures = [...page.querySelectorAll('img')];
  if (pictures.some((i) => !i.getAttribute('alt')?.trim())) say(false, 'A picture has no description. Many people see that instead of the picture');
  if (pictures.some((i) => /^http:/i.test(i.src))) say(false, 'A picture uses http. Many mail apps only show https');

  const size = new Blob([html]).size;
  if (size > 100_000) say(true, `The email is ${Math.round(size / 1000)} KB. Gmail cuts it off after 102`);
  if (html && !text.trim()) say(false, 'There is no plain text version. Spam filters like to see one');
  if (page.querySelector('script, form, iframe, video')) say(true, 'Mail apps remove scripts, forms, frames and videos');
  if (/newsletter|weekly|monthly|digest/i.test(subject) && !source.includes('unsubscribe_url')) say(false, 'This looks like a newsletter, but has no unsubscribe link');
  if (subject.length > 90) say(false, 'The subject is long. Phones show about 40 characters');
  const odd = needs.variables.filter((v) => /^(first_name|name)$/i.test(v) && new RegExp(`(Hi|Hello|Dear)\\s+\\{\\{\\s*\\.?${v}\\s*\\}\\}`).test(source));
  if (odd.length) say(false, `If ${odd[0]} is empty, the greeting has a hole. Give it a fallback, such as “there”`);
  return out;
}
