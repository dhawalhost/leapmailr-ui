// Writes the starter designs for the server. Run it after changing them:
//   npm run starters -- ../leapmailr/database/starters.json
import { writeFileSync } from 'node:fs';
import { defaultBrand } from '../lib/email/design';
import { render } from '../lib/email/render';
import { starters } from '../lib/email/starters';
import { needsOf } from '../lib/template-variables';

// The same IDs each time, so a run without changes changes nothing.
const steady = (json: string) => {
  const seen = new Map<string, string>();
  return json.replace(/"id":"(b[0-9a-z]+)"/g, (_, id) => {
    if (!seen.has(id)) seen.set(id, `s${seen.size + 1}`);
    return `"id":"${seen.get(id)}"`;
  });
};

const out = starters.map(({ design, sample, ...s }) => {
  const { html, text } = render(design, defaultBrand, s.subject);
  const { variables, lists } = needsOf(s.subject, html, text);
  return { ...s, html, text, variables: [...variables, ...Object.keys(lists)], design: JSON.parse(steady(JSON.stringify(design))), sample };
});
writeFileSync(process.argv[2] ?? 'starters.json', `${JSON.stringify(out, null, 2)}\n`);
