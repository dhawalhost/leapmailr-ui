export interface Template {
  id: string;
  name: string;
  description?: string;
  category?: string;
  subject: string;
  html_content?: string;
  text_content?: string;
  variables?: string | string[] | null;
  updated_at?: string;
  auto_reply_enabled?: boolean;
  auto_reply_template_id?: string;
}

const reserved = ['end', 'else', 'break', 'continue', 'unsubscribe_url'];

/** Finds the {{name}}, {{.name}} and {{if .name}} variables used in template text. */
export const findVariables = (...sources: (string | null | undefined)[]): string[] => {
  const names = new Set<string>();
  for (const [, name] of sources.join('\n').matchAll(/\{\{\s*(?:(?:else\s+)?(?:if|with)\s+\.|\.?)([A-Za-z_]\w*)\s*\}\}/g)) {
    if (!reserved.includes(name)) names.add(name);
  }
  return [...names];
};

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
export const variablesOf = (t: Template) => [...new Set([...declared(t.variables), ...findVariables(t.subject, t.html_content, t.text_content)])];

/** Fills variables in for a preview. Empty ones show their name in brackets. */
export const fillVariables = (source: string, values: Record<string, string>) =>
  source.replace(/\{\{\s*\.?([A-Za-z_]\w*)\s*\}\}/g, (match, name) => (name in values ? values[name] || `[${name}]` : match));
