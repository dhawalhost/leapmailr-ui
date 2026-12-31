// Copies the API description from the backend into lib/openapi.json, which the
// documentation page reads. Pass a path to use a local copy:
//   npm run api-docs -- ../leapmailr/handlers/openapi.yaml
import { readFile, writeFile } from 'node:fs/promises';
import { parse } from 'yaml';

const local = process.argv[2];
const source = local
  ? await readFile(local, 'utf8')
  : await fetch('https://raw.githubusercontent.com/dhawalhost/leapmailr/main/handlers/openapi.yaml').then((r) => {
      if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
      return r.text();
    });
await writeFile(new URL('../lib/openapi.json', import.meta.url), `${JSON.stringify(parse(source), null, 2)}\n`);
