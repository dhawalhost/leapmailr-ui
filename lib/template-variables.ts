export interface Template {
  id: string;
  name: string;
  description?: string;
  category?: string;
  subject: string;
  html_content?: string;
  text_content?: string;
  variables?: string | string[] | null;
  /** The visual editor's blocks. Missing for templates written as HTML. */
  design?: unknown;
  sample_data?: Values | null;
  project_id?: string;
  version?: number;
  updated_at?: string;
  auto_reply_enabled?: boolean;
  auto_reply_template_id?: string;
}

/** What fills a template in. Lists hold one object for each row. */
export type Values = Record<string, unknown>;

// ---- a small reader of Go templates: variables, if, with and range ----

type Node = string | { kind: 'value'; name: string; source: string } | { kind: 'other'; name: string; source: string } | { kind: 'if' | 'with' | 'range'; name: string; source: string; then: Node[]; otherwise: Node[] };

function parse(source: string): Node[] {
  const root: Node[] = [];
  const open: { node: Exclude<Node, string> & { then: Node[]; otherwise: Node[] }; into: Node[] }[] = [];
  let into = root;
  for (const part of source.split(/(\{\{[\s\S]*?\}\})/)) {
    const action = /^\{\{-?\s*([\s\S]*?)\s*-?\}\}$/.exec(part)?.[1];
    if (action === undefined) {
      if (part) into.push(part);
      continue;
    }
    const [, word, rest] = /^(\w+)?\s*([\s\S]*)$/.exec(action)!;
    const field = /^\$?\.?([A-Za-z_]\w*)$/.exec(rest)?.[1] ?? '';
    if (word === 'if' || word === 'with' || word === 'range') {
      const node = { kind: word, name: field, source: rest, then: [], otherwise: [] } as (typeof open)[number]['node'];
      into.push(node);
      open.push({ node, into });
      into = node.then;
    } else if (word === 'else' && open.length) {
      const top = open.at(-1)!;
      into = top.node.otherwise;
      const again = /^if\s+\.([A-Za-z_]\w*)$/.exec(rest)?.[1] ?? '';
      if (/^if\s/.test(rest)) { // the rest up to {{end}} belongs to a second if
        const node = { kind: 'if', name: again, source: rest, then: [], otherwise: [] } as (typeof open)[number]['node'];
        into.push(node);
        top.node = node;
        into = node.then;
      }
    } else if (word === 'end' && open.length) {
      into = open.pop()!.into;
    } else {
      const name = /^\.?([A-Za-z_]\w*)$/.exec(action)?.[1] ?? (action === '.' ? '.' : '');
      into.push(name ? { kind: 'value', name, source: part } : { kind: 'other', name, source: part });
    }
  }
  return root;
}

/** Names LeapMailr fills in by itself. */
const automatic = ['unsubscribe_url'];

export interface Needs {
  variables: string[];
  /** Lists that are repeated, with the fields of each row. */
  lists: Record<string, string[]>;
}

/** Fields in an expression, such as eq .plan "pro". $.name is outside any list. */
const fieldsIn = (expression: string) => [...expression.replace(/"[^"]*"|`[^`]*`/g, '').matchAll(/(?<![\w.)])(\$?)\.([A-Za-z_]\w*)/g)].map((m) => ({ top: m[1] === '$', name: m[2] }));

/** What has to be filled in for these texts. */
export function needsOf(...sources: (string | null | undefined)[]): Needs {
  const variables = new Set<string>();
  const lists: Record<string, Set<string>> = {};
  const top = (name: string) => {
    if (name && name !== '.' && !automatic.includes(name)) variables.add(name);
  };
  const walk = (nodes: Node[], add: (name: string) => void) => nodes.forEach((n) => {
    if (typeof n === 'string') return;
    if (n.kind === 'value') return add(n.name);
    if (n.kind === 'range' && n.name) {
      const fields = (lists[n.name] ??= new Set());
      walk(n.then, (name) => name && name !== '.' && fields.add(name));
      return walk(n.otherwise, add);
    }
    fieldsIn(n.source).forEach((f) => (f.top ? top : add)(f.name));
    if (n.kind === 'other') return;
    // Inside {{with}}, fields belong to the thing it names.
    if (n.kind === 'if') walk(n.then, add);
    walk(n.otherwise, add);
  });
  for (const s of sources) if (s) walk(parse(s), top);
  for (const name of Object.keys(lists)) variables.delete(name);
  return { variables: [...variables], lists: Object.fromEntries(Object.entries(lists).map(([k, v]) => [k, [...v]])) };
}

/** Names saved with the template, as a JSON list, a comma-separated list or an array. */
const declared = (variables: Template['variables']): string[] => {
  let list: unknown = variables;
  if (typeof variables === 'string') {
    try {
      list = JSON.parse(variables);
    } catch {
      list = variables.split(',');
    }
  }
  return Array.isArray(list) ? list.map((v) => String(v).trim().replace(/^\./, '')).filter(Boolean) : [];
};

/** Saved names plus any the text uses, so none go out empty unnoticed. */
export const needsOfTemplate = (t: Template): Needs => {
  const found = needsOf(t.subject, t.html_content, t.text_content);
  return { ...found, variables: [...new Set([...found.variables, ...declared(t.variables).filter((v) => !(v in found.lists))])] };
};
export const variablesOf = (t: Template) => {
  const { variables, lists } = needsOfTemplate(t);
  return [...variables, ...Object.keys(lists)];
};

/** Values for a preview: the given ones, and [name] for the rest. Lists get two rows. */
export function withPlaceholders({ variables, lists }: Needs, given: Values): Values {
  const out: Values = { unsubscribe_url: 'https://example.com/unsubscribe', ...given };
  for (const v of variables) if (out[v] === undefined || out[v] === '') out[v] = /(url|link|image|photo|picture|logo)$/i.test(v) ? `https://example.com/${v}` : `[${v}]`;
  for (const [name, fields] of Object.entries(lists)) {
    if (!Array.isArray(out[name]) || (out[name] as unknown[]).length === 0) out[name] = [1, 2].map(() => Object.fromEntries(fields.map((f) => [f, `[${f}]`])));
  }
  return out;
}

const escapeHTML = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Fills a template in without the server, for small previews. */
export function fillVariables(source: string, values: Values, html = true): string {
  const walk = (nodes: Node[], dot: unknown): string => nodes.map((n) => {
    if (typeof n === 'string') return n;
    if (n.kind === 'other') return n.source;
    const at = n.name === '.' ? dot : (dot as Values | null)?.[n.name];
    if (n.kind === 'value') return at === undefined || at === null ? '' : html ? escapeHTML(String(at)) : String(at);
    const some = Array.isArray(at) ? at.length > 0 : Boolean(at);
    if (!some) return walk(n.otherwise, dot);
    if (n.kind === 'range') return Array.isArray(at) ? at.map((row) => walk(n.then, row)).join('') : '';
    return walk(n.then, n.kind === 'with' ? at : dot);
  }).join('');
  return walk(parse(source), values);
}
