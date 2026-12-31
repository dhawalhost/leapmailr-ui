/** What the visual editor saves. The HTML and the text of the email are made from it by render.ts. */

export interface Mark { type: string; attrs?: Record<string, unknown> }
/** Formatted text, in the format of the TipTap editor. */
export interface Doc { type: string; text?: string; attrs?: Record<string, unknown>; marks?: Mark[]; content?: Doc[] }

export type Align = 'left' | 'center' | 'right';

export type Block = { id: string } & (
  | { type: 'heading'; doc: Doc; align: Align; size: 'large' | 'small' }
  | { type: 'text'; doc: Doc; align: Align }
  | { type: 'button'; label: string; href: string; align: Align; wide: boolean }
  | { type: 'image'; src: string; alt: string; href: string; width: number; align: Align }
  | { type: 'logo'; align: Align }
  | { type: 'columns'; cells: Block[][] }
  | { type: 'details'; rows: { label: string; value: string }[] }
  | { type: 'list'; name: string; fields: { key: string; label: string }[] }
  | { type: 'divider' }
  | { type: 'spacer'; height: number }
  | { type: 'html'; code: string }
  | { type: 'footer'; doc: Doc; unsubscribe: boolean }
);
export type BlockType = Block['type'];
export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>;

export interface Design {
  version: 1;
  preheader: string;
  blocks: Block[];
  /** The template's own copy, so changing the brand assets never changes it. The starters have none. */
  look?: Brand;
}

/** How one email looks. */
export interface Brand {
  name: string;
  logo: string;
  logoWidth: number;
  accent: string;
  background: string;
  card: string;
  text: string;
  font: keyof typeof fonts;
  corners: 'round' | 'square';
}

/** What a project offers: saved logos and colors, and the look new templates start with. */
export interface BrandAssets {
  look: Brand;
  logos: { name: string; url: string }[];
  colors: { name: string; value: string }[];
}

/** Fonts that every mail app has. */
export const fonts = {
  system: { name: 'System', stack: "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif" },
  arial: { name: 'Arial', stack: 'Arial,Helvetica,sans-serif' },
  verdana: { name: 'Verdana', stack: 'Verdana,Geneva,sans-serif' },
  trebuchet: { name: 'Trebuchet', stack: "'Trebuchet MS',Tahoma,sans-serif" },
  georgia: { name: 'Georgia', stack: 'Georgia,serif' },
  times: { name: 'Times', stack: "'Times New Roman',Times,serif" },
};

export const defaultBrand: Brand = {
  name: '', logo: '', logoWidth: 140, accent: '#17211d', background: '#f4f6f5', card: '#ffffff', text: '#17211d', font: 'system', corners: 'round',
};

const color = /^#[0-9a-f]{6}$/i;

/** A saved look. Anything missing or odd falls back to the default. */
export function brandOf(saved: unknown): Brand {
  const b = { ...defaultBrand, ...(saved && typeof saved === 'object' ? saved as Partial<Brand> : {}) };
  for (const key of ['accent', 'background', 'card', 'text'] as const) if (!color.test(b[key])) b[key] = defaultBrand[key];
  if (!(b.font in fonts)) b.font = 'system';
  b.logoWidth = Math.min(400, Math.max(40, Number(b.logoWidth) || defaultBrand.logoWidth));
  return b;
}

/** The project's saved brand assets. */
export function assetsOf(saved: unknown): BrandAssets {
  const a = (saved && typeof saved === 'object' ? saved : {}) as Partial<BrandAssets>;
  return {
    look: brandOf(a.look),
    logos: (Array.isArray(a.logos) ? a.logos : []).filter((l) => l?.url).map((l) => ({ name: String(l.name ?? ''), url: String(l.url) })),
    colors: (Array.isArray(a.colors) ? a.colors : []).filter((c) => color.test(c?.value)).map((c) => ({ name: String(c.name ?? ''), value: c.value.toLowerCase() })),
  };
}

let counter = 0;
export const newID = () => `b${Date.now().toString(36)}${(counter += 1).toString(36)}`;

/**
 * Plain text as a document, with a paragraph for each line. {{name}} becomes a
 * variable, and {{name|there}} one that says "there" when it is empty.
 */
export function docOf(...lines: string[]): Doc {
  return {
    type: 'doc',
    content: lines.map((line) => ({
      type: 'paragraph',
      content: line.split(/(\{\{\s*\.?[A-Za-z_]\w*\s*(?:\|[^{}]*)?\}\})/).filter(Boolean).map((part) => {
        const found = /^\{\{\s*\.?(\w+)\s*(?:\|([^{}]*))?\}\}$/.exec(part);
        return found ? { type: 'variable', attrs: { name: found[1], fallback: found[2] ?? '' } } : { type: 'text', text: part };
      }),
    })),
  };
}

export function newBlock(type: BlockType): Block {
  const id = newID();
  switch (type) {
    case 'heading': return { id, type, doc: docOf('Heading'), align: 'left', size: 'large' };
    case 'text': return { id, type, doc: docOf('Write something here.'), align: 'left' };
    case 'button': return { id, type, label: 'Open', href: 'https://', align: 'left', wide: false };
    case 'image': return { id, type, src: '', alt: '', href: '', width: 100, align: 'center' };
    case 'logo': return { id, type, align: 'left' };
    case 'columns': return { id, type, cells: [[newBlock('text')], [newBlock('text')]] };
    case 'details': return { id, type, rows: [{ label: 'Order', value: '{{order_number}}' }] };
    case 'list': return { id, type, name: 'items', fields: [{ key: 'name', label: 'Item' }, { key: 'price', label: 'Price' }] };
    case 'divider': return { id, type };
    case 'spacer': return { id, type, height: 24 };
    case 'html': return { id, type, code: '<p>Your own HTML</p>' };
    case 'footer': return { id, type, doc: docOf('You get this email because you have an account with us.'), unsubscribe: false };
  }
}

export const blankDesign = (): Design => ({
  version: 1,
  preheader: '',
  blocks: [newBlock('logo'), { ...newBlock('heading') }, { id: newID(), type: 'text', doc: docOf('Hi {{name|there}},', 'Write something here.'), align: 'left' }, newBlock('button'), newBlock('footer')],
});

const known = ['heading', 'text', 'button', 'image', 'logo', 'columns', 'details', 'list', 'divider', 'spacer', 'html', 'footer'];

/** Reads a saved design. Returns null for one this version can't edit. */
export function readDesign(saved: unknown): Design | null {
  const d = saved as Design | null | undefined;
  if (!d || typeof d !== 'object' || d.version !== 1 || !Array.isArray(d.blocks)) return null;
  const ok = (blocks: Block[]): boolean => blocks.every((b) => known.includes(b?.type) && (b.type !== 'columns' || b.cells.every(ok)));
  return ok(d.blocks) ? { ...d, preheader: d.preheader ?? '', ...(d.look ? { look: brandOf(d.look) } : {}) } : null;
}

// ---- changes ----

type Edit = (blocks: Block[], index: number) => Block[];

/** Applies an edit to the list that holds a block, at the top or in a column. */
function editList(blocks: Block[], id: string, edit: Edit): Block[] {
  const at = blocks.findIndex((b) => b.id === id);
  if (at >= 0) return edit(blocks, at);
  return blocks.map((b) => (b.type === 'columns' ? { ...b, cells: b.cells.map((cell) => editList(cell, id, edit)) } : b));
}

export function findBlock(blocks: Block[], id: string): Block | undefined {
  for (const b of blocks) {
    if (b.id === id) return b;
    const inside = b.type === 'columns' ? findBlock(b.cells.flat(), id) : undefined;
    if (inside) return inside;
  }
  return undefined;
}

export const updateBlock = (blocks: Block[], next: Block) => editList(blocks, next.id, (list, i) => list.with(i, next));
export const removeBlock = (blocks: Block[], id: string) => editList(blocks, id, (list, i) => list.toSpliced(i, 1));
export const insertAfter = (blocks: Block[], id: string, block: Block) => editList(blocks, id, (list, i) => list.toSpliced(i + 1, 0, block));
export const moveBlock = (blocks: Block[], id: string, by: -1 | 1) => editList(blocks, id, (list, i) => {
  if (i + by < 0 || i + by >= list.length) return list;
  return list.with(i, list[i + by]).with(i + by, list[i]);
});

const freshIDs = (b: Block): Block => ({ ...b, id: newID(), ...(b.type === 'columns' ? { cells: b.cells.map((c) => c.map(freshIDs)) } : {}) }) as Block;
export function duplicateBlock(blocks: Block[], id: string): [Block[], string] {
  const copy = freshIDs(findBlock(blocks, id)!);
  return [insertAfter(blocks, id, copy), copy.id];
}
