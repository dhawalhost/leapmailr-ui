import { type Align, type Block, type Brand, type Design, type Doc, fonts, type Mark } from './design';

/**
 * Turns a design into the HTML and the text of an email. It uses tables and
 * inline styles, because many mail apps ignore everything else. {{variables}}
 * stay in place, and the server fills them in and escapes them.
 */

const WIDTH = 600;
const PADDING = 32;

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const variable = /\{\{\s*\.?([A-Za-z_]\w*)\s*\}\}/g;

/** In the editor, variables are shown as tags instead of braces. */
const shown = (html: string, edit: boolean) => (edit ? html.replace(variable, '<span data-variable>$1</span>') : html);

/** Links that can do harm, or can't work, are left out. */
export function safeLink(href: string): string {
  const s = href.trim();
  if (/^(https?:\/\/[^\s/]|mailto:.+|tel:.+|\{\{)/i.test(s)) return s;
  return /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(s) ? `https://${s}` : '';
}
const safeImage = (src: string) => (/^(https?:\/\/\S+|\{\{.*)$/i.test(src.trim()) ? src.trim() : '');

/** Black or white, whichever is easier to read on a color. */
export function readableOn(color: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(color.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.36 ? '#000000' : '#ffffff';
}

/** Mixes two colors, for quiet text and lines that fit any brand. */
export function mix(a: string, b: string, share: number): string {
  return `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
}

interface Look { brand: Brand; edit: boolean; width: number; quiet: string; line: string }

// ---- formatted text ----

const variableTag = ({ name, fallback }: { name?: unknown; fallback?: unknown }, edit: boolean) => {
  const n = String(name ?? '').replace(/\W/g, '');
  if (edit) return `<span data-variable>${n}</span>`;
  return fallback ? `{{if .${n}}}{{.${n}}}{{else}}${escape(String(fallback))}{{end}}` : `{{${n}}}`;
};

function marked(html: string, marks: Mark[] = [], look: Look): string {
  return marks.reduce((inner, m) => {
    switch (m.type) {
      case 'bold': return `<strong>${inner}</strong>`;
      case 'italic': return `<em>${inner}</em>`;
      case 'underline': return `<u>${inner}</u>`;
      case 'strike': return `<s>${inner}</s>`;
      case 'link': {
        const href = safeLink(String(m.attrs?.href ?? ''));
        return href ? `<a href="${escape(href)}" target="_blank" style="color:${linkColor(look.brand)};text-decoration:underline;">${inner}</a>` : inner;
      }
      default: return inner;
    }
  }, html);
}

/** The accent, unless it can't be read on the card. */
export function linkColor(brand: Brand) {
  return readableOn(brand.accent) === readableOn(brand.card) ? brand.text : brand.accent;
}

const inline = (nodes: Doc[] = [], look: Look): string => nodes.map((n) => {
  if (n.type === 'text') return marked(shown(escape(n.text ?? ''), look.edit), n.marks, look);
  if (n.type === 'variable') return marked(variableTag(n.attrs ?? {}, look.edit), n.marks, look);
  return n.type === 'hardBreak' ? '<br>' : inline(n.content, look);
}).join('');

function docHTML(doc: Doc, look: Look, gap = 14): string {
  const nodes = doc.content ?? [];
  return nodes.map((n, i) => {
    const margin = `margin:0 0 ${i === nodes.length - 1 ? 0 : gap}px;`;
    if (n.type === 'bulletList' || n.type === 'orderedList') {
      const tag = n.type === 'bulletList' ? 'ul' : 'ol';
      return `<${tag} style="${margin}padding:0 0 0 24px;">${(n.content ?? []).map((li) => `<li style="margin:0 0 4px;">${(li.content ?? []).map((p) => (
        /List$/.test(p.type) ? docHTML({ type: 'doc', content: [p] }, look) : inline(p.content, look))).join('<br>')}</li>`).join('')}</${tag}>`;
    }
    return `<p style="${margin}">${inline(n.content, look) || '&nbsp;'}</p>`;
  }).join('\n');
}

function docText(doc: Doc): string {
  const line = (nodes: Doc[] = []): string => nodes.map((n) => {
    if (n.type === 'hardBreak') return '\n';
    if (n.type === 'variable') return variableTag(n.attrs ?? {}, false).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    if (n.type !== 'text') return line(n.content);
    const href = safeLink(String(n.marks?.find((m) => m.type === 'link')?.attrs?.href ?? ''));
    return href && href !== n.text ? `${n.text} (${href})` : n.text ?? '';
  }).join('');
  return (doc.content ?? []).map((n) => {
    if (n.type === 'bulletList') return (n.content ?? []).map((li) => `- ${line(li.content)}`).join('\n');
    if (n.type === 'orderedList') return (n.content ?? []).map((li, i) => `${i + 1}. ${line(li.content)}`).join('\n');
    return line(n.content);
  }).join('\n\n');
}

// ---- blocks ----

const table = (inner: string, attrs = '', style = '') => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"${attrs}${style && ` style="${style}"`}>${inner}</table>`;
const placed = (align: Align, inner: string) => `<div style="text-align:${align};">${inner}</div>`;
/** Plain strings that may hold variables, such as a button's label. */
const words = (s: string, look: Look) => shown(escape(s), look.edit);

export function blockHTML(b: Block, look: Look): string {
  const { brand, edit } = look;
  const radius = brand.corners === 'round' ? 8 : 0;
  switch (b.type) {
    case 'heading': {
      const size = b.size === 'large' ? 26 : 19;
      return `<h${b.size === 'large' ? 1 : 2} style="margin:0;font-size:${size}px;line-height:1.25;font-weight:bold;text-align:${b.align};">${(b.doc.content ?? []).map((p) => inline(p.content, look)).join('<br>')}</h${b.size === 'large' ? 1 : 2}>`;
    }
    case 'text': return placed(b.align, docHTML(b.doc, look));
    case 'button': {
      const href = safeLink(b.href);
      const style = `display:${b.wide ? 'block' : 'inline-block'};padding:13px 22px;color:${readableOn(brand.accent)};text-decoration:none;font-weight:bold;text-align:center;`;
      const button = table(`<tr><td align="center" bgcolor="${brand.accent}" style="background:${brand.accent};border-radius:${radius}px;mso-padding-alt:13px 22px;"><a ${href && !edit ? `href="${escape(href)}" ` : ''}target="_blank" style="${style}">${words(b.label, look)}</a></td></tr>`,
        b.wide ? ' width="100%"' : '');
      return b.wide ? button : table(`<tr><td align="${b.align}">${button}</td></tr>`, ' width="100%"');
    }
    case 'image': {
      const src = safeImage(b.src);
      if (!src) return edit ? `<div data-placeholder>${b.src.trim() ? 'This address is not a picture on the web' : 'Add the web address of a picture'}</div>` : '';
      const width = Math.round((look.width * Math.min(100, Math.max(10, b.width))) / 100);
      const img = edit && src.startsWith('{{') ? `<div data-placeholder>${words(src, look)}</div>`
        : `<img src="${escape(src)}" alt="${escape(b.alt)}" width="${width}" style="display:inline-block;width:100%;max-width:${width}px;height:auto;border:0;border-radius:${radius}px;">`;
      const href = safeLink(b.href);
      return placed(b.align, href && !edit ? `<a href="${escape(href)}" target="_blank">${img}</a>` : img);
    }
    case 'logo': {
      const src = safeImage(brand.logo);
      if (src) return placed(b.align, `<img src="${escape(src)}" alt="${escape(brand.name)}" width="${brand.logoWidth}" style="display:inline-block;width:${brand.logoWidth}px;max-width:100%;height:auto;border:0;">`);
      if (brand.name) return `<div style="font-size:18px;font-weight:bold;text-align:${b.align};">${escape(brand.name)}</div>`;
      return edit ? '<div data-placeholder>Your logo goes here</div>' : '';
    }
    case 'columns': {
      const gap = 24;
      const width = Math.floor((look.width - gap * (b.cells.length - 1)) / b.cells.length);
      const inner = { ...look, width };
      const cells = b.cells.map((cell, i) => (
        `${i > 0 ? `<!--[if mso]></td><td width="${gap}">&nbsp;</td><td width="${width}" valign="top"><![endif]-->` : ''}<div class="column" style="display:inline-block;width:100%;max-width:${width}px;vertical-align:top;font-size:16px;${i > 0 ? `margin-left:${gap}px;` : ''}">${stack(cell, inner, 12)}</div>`));
      // No spaces between the columns, or the last one drops to the next line.
      return `<div style="font-size:0;"><!--[if mso]><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td width="${width}" valign="top"><![endif]-->${cells.join('')}<!--[if mso]></td></tr></table><![endif]--></div>`;
    }
    case 'details': return table(b.rows.map((r) => (
      `<tr><td width="34%" valign="top" style="padding:10px 12px 10px 0;border-top:1px solid ${look.line};color:${look.quiet};">${words(r.label, look)}</td><td valign="top" style="padding:10px 0;border-top:1px solid ${look.line};">${words(r.value, look)}</td></tr>`)).join('\n'),
    ' width="100%"', `border-bottom:1px solid ${look.line};`);
    case 'list': {
      const key = (s: string) => s.replace(/\W/g, '');
      const side = (i: number) => (i > 0 && i === b.fields.length - 1 ? 'right' : 'left');
      const cell = (i: number, style: string, inner: string) => `<td align="${side(i)}" valign="top" style="padding:10px ${i === b.fields.length - 1 ? 0 : 12}px 10px 0;border-top:1px solid ${look.line};${style}">${inner}</td>`;
      const head = b.fields.some((f) => f.label) ? `<tr>${b.fields.map((f, i) => cell(i, `border-top:0;color:${look.quiet};font-size:14px;`, escape(f.label))).join('')}</tr>\n` : '';
      const row = `<tr>${b.fields.map((f, i) => cell(i, '', edit ? `<span data-variable>${key(f.key)}</span>` : `{{with .${key(f.key)}}}{{.}}{{end}}`)).join('')}</tr>`;
      return table(edit ? head + row + row : `${head}{{range .${key(b.name)}}}${row}\n{{end}}`, ' width="100%"', `border-bottom:1px solid ${look.line};`);
    }
    case 'divider': return `<div style="border-top:1px solid ${look.line};font-size:0;line-height:0;">&nbsp;</div>`;
    case 'spacer': return `<div style="height:${b.height}px;line-height:${b.height}px;font-size:0;">&nbsp;</div>`;
    case 'html': return b.code;
    case 'footer': {
      const link = edit ? '<u>Unsubscribe</u>' : `{{if .unsubscribe_url}}<a href="{{.unsubscribe_url}}" target="_blank" style="color:inherit;text-decoration:underline;">Unsubscribe</a>{{end}}`;
      return `<div style="font-size:13px;line-height:1.5;">${docHTML(b.doc, look, 8)}${b.unsubscribe ? `<p style="margin:8px 0 0;">${link}</p>` : ''}</div>`;
    }
  }
}

const stack = (blocks: Block[], look: Look, gap: number) => blocks.map((b) => blockHTML(b, look)).filter(Boolean).map((html, i, all) => (
  `<div style="padding:0 0 ${i === all.length - 1 ? 0 : gap}px;">${html}</div>`)).join('\n');

function blockText(b: Block): string {
  switch (b.type) {
    case 'heading': case 'text': return docText(b.doc);
    case 'button': { const href = safeLink(b.href); return href ? `${b.label}:\n${href}` : b.label; }
    case 'image': return b.alt ? `[${b.alt}]` : '';
    case 'columns': return b.cells.map((c) => c.map(blockText).filter(Boolean).join('\n\n')).filter(Boolean).join('\n\n');
    case 'details': return b.rows.map((r) => `${r.label}: ${r.value}`).join('\n');
    case 'list': return `{{range .${b.name.replace(/\W/g, '')}}}- ${b.fields.map((f) => `{{with .${f.key.replace(/\W/g, '')}}}{{.}}{{end}}`).join('  ')}\n{{end}}`.trimEnd();
    case 'divider': return '---';
    case 'html': return b.code.replace(/<(style|script)[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(p|div|h\d|li|tr)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
    case 'footer': return `${docText(b.doc)}${b.unsubscribe ? '{{if .unsubscribe_url}}\n\nUnsubscribe: {{.unsubscribe_url}}{{end}}' : ''}`;
    default: return '';
  }
}

/** How things look inside the email, for the editor to use too. */
export const lookOf = (brand: Brand, edit = false): Look => ({
  brand, edit, width: WIDTH - 2 * PADDING, quiet: mix(brand.text, brand.card, 0.68), line: mix(brand.text, brand.card, 0.16),
});

export function render(design: Design, brand: Brand, title = ''): { html: string; text: string } {
  const look = lookOf(brand);
  const body = design.blocks.filter((b) => b.type !== 'footer');
  const footers = design.blocks.filter((b) => b.type === 'footer');
  const font = fonts[brand.font].stack;
  const outside = mix(readableOn(brand.background) === '#000000' ? '#000000' : '#ffffff', brand.background, 0.62);
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escape(title)}</title>
<style>
@media (max-width: 600px) {
  .column { max-width: 100% !important; margin: 0 0 20px !important; }
  .card { padding: 24px 20px !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background:${brand.background};">
${design.preheader ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escape(design.preheader)}</div>\n` : ''}${table(`<tr><td align="center" style="padding:32px 16px;">
<!--[if mso]><table role="presentation" width="${WIDTH}" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
${table(`<tr><td class="card" bgcolor="${brand.card}" style="padding:${PADDING}px;background:${brand.card};border-radius:${brand.corners === 'round' ? 12 : 0}px;font-family:${font};font-size:16px;line-height:1.55;color:${brand.text};text-align:left;">
${stack(body, look, 20)}
</td></tr>`, ' width="100%"', `max-width:${WIDTH}px;`)}
${footers.length ? table(`<tr><td style="padding:20px ${PADDING}px 0;font-family:${font};color:${outside};text-align:left;">
${stack(footers, { ...look, brand: { ...brand, card: brand.background, text: outside } }, 12)}
</td></tr>`, ' width="100%"', `max-width:${WIDTH}px;`) : ''}
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>`, ` width="100%" bgcolor="${brand.background}"`, `background:${brand.background};`)}
</body>
</html>
`;
  // Every row of a list already ends its line.
  const text = `${[...body, ...footers].map(blockText).filter(Boolean).join('\n\n').replaceAll('\n{{end}}\n\n', '\n{{end}}\n')}\n`;
  return { html, text };
}
