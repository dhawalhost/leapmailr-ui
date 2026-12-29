/** Finds the {{name}} and {{.name}} variables used in template text. */
export const findVariables = (...sources: (string | null | undefined)[]): string[] => {
  const names = new Set<string>();
  for (const [, name] of sources.join('\n').matchAll(/\{\{\s*\.?([A-Za-z_]\w*)\s*\}\}/g)) {
    if (!['end', 'else', 'break', 'continue', 'unsubscribe_url'].includes(name)) names.add(name);
  }
  return [...names];
};

/** Fills variables in for a preview. Empty ones show their name in brackets. */
export const fillVariables = (source: string, values: Record<string, string>) =>
  source.replace(/\{\{\s*\.?([A-Za-z_]\w*)\s*\}\}/g, (match, name) => (name in values ? values[name] || `[${name}]` : match));
