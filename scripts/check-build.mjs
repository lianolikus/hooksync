// Post-build checks for the static client bundle. The API runs as Vercel
// functions in api/, which all delegate to backend/index.ts (checked by tests).
import { readFile, readdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const files = await readdir('dist/client/assets');
const html = await readFile('dist/client/index.html', 'utf8');
assert.ok(html.includes('<div id="root">') || html.includes('<div id="root"'), 'index.html has a root element');
for (const match of html.matchAll(/(?:href|src)="\/(assets\/[^"]+)"/g)) {
  assert.ok(files.includes(match[1].replace(/^assets\//, '')), 'missing asset ' + match[1]);
}
for (const file of files.filter(x => x.endsWith('.js'))) {
  const contents = await readFile('dist/client/assets/' + file, 'utf8');
  assert.doesNotMatch(contents,
    /OPENAI_API_KEY|GOOGLE_CLIENT_(?:ID|SECRET)|HOOKYARN_(?:VAULT_KEY|BASE_URL|MODEL_ID|SESSION_SECRET|APP_PASSWORD)|ENTRIM_API_KEY|SUBTEXT_API_KEY|api\.entrim\.ai/);
}
console.log('Client assets, references and browser bundles checked.');
