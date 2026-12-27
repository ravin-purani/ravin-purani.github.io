// Makes deliberate mistakes in the details file and checks that each one stops the build.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { missingFiles, render } from '../scripts/build.mjs';
import { readDetails } from '../scripts/details.mjs';

const good = readFileSync(new URL('./sample-details.yml', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const template = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
const change = (from, to) => {
  const next = good.replace(from, to);
  assert.notEqual(next, good, `test setup: ${from} not found`);
  return next;
};
const line = (field, value) => change(new RegExp(`^${field}: .*$`, 'm'), () => `${field}: ${value}`);

test('the sample details are valid', () => assert.deepEqual(readDetails(good).problems, []));

const mistakes = {
  'missing field': [change(/^line: .*\n/m, ''), /"line" is missing/],
  'empty field': [line('name', ''), /"name" is missing or empty/],
  'misspelled field': [change(/^curious_about:/m, 'curios_about:'), /"curios_about" is not a known field/],
  'same field twice': [`${good}\nname: Someone\n`, /Line \d+: .*unique/i],
  'colon without quotes': [line('curious_about', 'One thing: AI'), /Line \d+/],
  'broken indentation': [change('  name: Sample Project', ' name: Sample Project'), /Line \d+/],
  'unclosed quote': [line('line', '"Hello'), /Line \d+/],
  'text that is too long': [line('line', 'a'.repeat(141)), /too long/],
  'number instead of text': [line('name', '2027'), /plain text/],
  'list turned into text': [change(/^about:\n(  - .*\n)+/m, 'about: Hello\n'), /should be a list/],
  'unsafe link': [change('https://example.org/', '"javascript:alert(1)"'), /https/],
  'link without https': [change('https://example.org/', 'http://example.org/'), /https/],
  'wrong site for a link': [change('https://github.com/sample', 'https://example.com/sample'), /GitHub link/],
  'look-alike site': [change('https://github.com/sample', 'https://github.com.example.com/x'), /GitHub link/],
  'WhatsApp link': [change('https://github.com/sample', 'https://wa.me/10000000000'), /phone number/],
  'phone number in text': [line('away_from_work', 'Call me on +00 00000 00000'), /phone number/],
  'bad email': [line('email', 'not-an-email'), /email address/],
  'bad form key': [line('form_key', 'abc'), /Web3Forms key/],
  'empty file': ['', /missing|indented/],
};
for (const [name, [source, expected]] of Object.entries(mistakes)) {
  test(`stops the build: ${name}`, () => assert.match(readDetails(source).problems.join('\n'), expected));
}

test('publishing needs a real form key', () => {
  assert.match(readDetails(line('form_key', 'TODO'), { requireFormKey: true }).problems.join(), /TODO/);
  assert.deepEqual(readDetails(good, { requireFormKey: true }).problems, []);
});

test('special characters show as text and cannot change the page', () => {
  const { details, problems } = readDetails(line('line', `'<script>alert("x")</script> & $& {{email}}'`));
  assert.deepEqual(problems, []);
  const html = render(template, details);
  assert.ok(!html.includes('<script>alert'));
  assert.ok(html.includes('&#60;script&#62;alert(&#34;x&#34;)&#60;/script&#62; &#38; $&#38; {{email}}'));
});

test('missing files are noticed', () => {
  assert.deepEqual(missingFiles('<img src="/a.jpg"><a href="/">x</a><link href="/b.css">', (p) => p === '/b.css'), ['/a.jpg']);
});
