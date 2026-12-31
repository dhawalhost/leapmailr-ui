import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assetsOf, type Block, brandOf, defaultBrand, type Design, docOf, duplicateBlock, findBlock, insertAfter, moveBlock, newBlock, readDesign, removeBlock, updateBlock } from '../lib/email/design';
import { mix, readableOn, render, safeLink } from '../lib/email/render';
import { starters } from '../lib/email/starters';
import { fillVariables, needsOf, withPlaceholders } from '../lib/template-variables';

const design = (...blocks: Block[]): Design => ({ version: 1, preheader: '', blocks });

test('every block renders, and escapes what people type', () => {
  const evil = '"><img src=x onerror=alert(1)>';
  const d = design(
    { ...newBlock('heading'), doc: docOf(evil) } as Block, { ...newBlock('text'), doc: docOf(evil) } as Block,
    { ...newBlock('button'), label: evil, href: 'javascript:alert(1)' } as Block, { ...newBlock('image'), src: 'https://x.com/a.png', alt: evil, href: evil } as Block,
    { ...newBlock('details'), rows: [{ label: evil, value: evil }] } as Block, { ...newBlock('list'), name: evil, fields: [{ key: evil, label: evil }] } as Block,
    newBlock('logo'), newBlock('columns'), newBlock('divider'), newBlock('spacer'), { ...newBlock('footer'), doc: docOf(evil), unsubscribe: true } as Block);
  const { html, text } = render({ ...d, preheader: evil }, { ...defaultBrand, name: evil, logo: evil }, evil);
  assert.doesNotMatch(html, /<img src=x|javascript:/);
  assert.match(html, /unsubscribe_url/);
  assert.ok(text.includes(evil));
});

test('links', () => {
  for (const [given, want] of [['https://a.com/x', 'https://a.com/x'], ['a.com/x', 'https://a.com/x'], ['{{url}}', '{{url}}'], ['mailto:a@b.c', 'mailto:a@b.c'], ['javascript:x', ''], ['https://', ''], [' data:text/html,x', '']]) {
    assert.equal(safeLink(given), want, given);
  }
});

test('formatted text', () => {
  const doc = { type: 'doc', content: [
    { type: 'paragraph', content: [{ type: 'text', text: 'Hi ' }, { type: 'variable', attrs: { name: 'name', fallback: 'there & co' } }, { type: 'text', text: ', see ', marks: [{ type: 'bold' }] }, { type: 'text', text: 'this', marks: [{ type: 'link', attrs: { href: 'a.com' } }] }] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'one' }] }] }] }] };
  const { html, text } = render(design({ id: 'a', type: 'text', align: 'left', doc }), defaultBrand);
  assert.match(html, /Hi \{\{if \.name\}\}\{\{\.name\}\}\{\{else\}\}there &amp; co\{\{end\}\}<strong>, see <\/strong><a href="https:\/\/a.com"/);
  assert.match(html, /<li[^>]*>one<\/li>/);
  assert.equal(text, 'Hi {{if .name}}{{.name}}{{else}}there & co{{end}}, see this (https://a.com)\n\n- one\n');
});

test('what a template needs, and filling it in', () => {
  const source = '{{name}} {{ .city }}{{if .vip}}*{{else if .new}}+{{end}}{{range .items}}{{.title}}{{with .price}}{{.}}{{end}}{{else}}{{nothing}}{{end}}{{unsubscribe_url}}{{printf "%s" .x}}{{if eq .plan "a.b"}}{{end}}{{range .items}}{{$.city}}{{end}}';
  const needs = needsOf(source);
  assert.deepEqual(needs, { variables: ['name', 'city', 'vip', 'new', 'nothing', 'x', 'plan'], lists: { items: ['title', 'price'] } });
  const values = withPlaceholders(needs, { name: '<b>', items: [{ title: 'Mug', price: 5 }, { title: 'Cup' }] });
  assert.equal(fillVariables('{{name}}/{{city}}{{range .items}}|{{.title}}{{with .price}}={{.}}{{end}}{{end}}', values), '&lt;b&gt;/[city]|Mug=5|Cup');
  assert.equal(fillVariables('{{if .a}}yes{{else if .b}}maybe{{else}}no{{end}}.', { b: 1 }), 'maybe.');
  assert.equal(fillVariables('a {{ b', {}), 'a {{ b');
});

test('moving blocks around, also inside columns', () => {
  const [a, c, b] = [newBlock('text'), newBlock('columns'), newBlock('divider')];
  const blocks = [a, c, b];
  const inner = c.type === 'columns' ? c.cells[0][0] : a;
  assert.deepEqual(moveBlock(blocks, a.id, 1).map((x) => x.id), [c.id, a.id, b.id]);
  assert.deepEqual(moveBlock(blocks, a.id, -1), blocks);
  const added = newBlock('button');
  assert.equal(findBlock(insertAfter(blocks, inner.id, added), added.id)?.id, added.id);
  assert.equal(findBlock(removeBlock(blocks, inner.id), inner.id), undefined);
  assert.equal((findBlock(updateBlock(blocks, { ...added, id: inner.id }), inner.id) as Block).type, 'button');
  const [copied, id] = duplicateBlock(blocks, c.id);
  assert.equal(copied.length, 4);
  assert.notEqual(id, c.id);
  assert.equal(new Set(JSON.stringify(copied).match(/"id":"\w+"/g)).size, 8);
});

test('saved looks and designs are checked', () => {
  assert.equal(brandOf({ accent: 'red;x' }).accent, defaultBrand.accent);
  assert.equal(brandOf({ font: 'comic' }).font, 'system');
  assert.equal(brandOf(null).logoWidth, 140);
  assert.equal(readDesign({ version: 1, blocks: [], look: { accent: 'x' } })?.look?.accent, defaultBrand.accent);
  assert.equal(readDesign({ version: 1, blocks: [] })?.look, undefined);
  assert.deepEqual(assetsOf(null), { look: defaultBrand, logos: [], colors: [] });
  assert.deepEqual(assetsOf({ logos: [{ url: '' }, { url: 'https://a.b/c.png' }], colors: [{ name: 'Moss', value: '#0A6B45' }, { value: 'red' }] }),
    { look: defaultBrand, logos: [{ name: '', url: 'https://a.b/c.png' }], colors: [{ name: 'Moss', value: '#0a6b45' }] });
  assert.equal(readDesign({ version: 2, blocks: [] }), null);
  assert.equal(readDesign({ version: 1, blocks: [{ type: 'video' }] }), null);
  assert.ok(readDesign({ version: 1, blocks: [newBlock('columns')] }));
  assert.equal(readableOn('#ffffff'), '#000000');
  assert.equal(readableOn('#0a6b45'), '#ffffff');
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
});

test('starters say what they need, and their samples cover it', () => {
  for (const s of starters) {
    const { html, text } = render(s.design, defaultBrand, s.subject);
    const { variables, lists } = needsOf(s.subject, html, text);
    assert.deepEqual([...variables, ...Object.keys(lists)].filter((v) => !(v in s.sample)), [], s.name);
    assert.deepEqual(Object.keys(s.sample).filter((v) => !variables.includes(v) && !(v in lists)), [], s.name);
  }
});
