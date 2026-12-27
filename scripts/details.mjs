// Reads content/details.yml and checks it. Every problem becomes a plain message.
import { parseDocument } from 'yaml';

const KNOWN_HOSTS = {
  linkedin: ['linkedin.com'],
  github: ['github.com'],
  instagram: ['instagram.com'],
  facebook: ['facebook.com'],
};
const PHONE_HOSTS = ['wa.me', 'whatsapp.com'];
const KEY = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const text = (max) => ({ kind: 'text', max });
const list = (min, max, item) => ({ kind: 'list', min, max, item });
const group = (fields) => ({ kind: 'group', fields });
const link = { kind: 'link' };

const SHAPE = group({
  name: text(60),
  line: text(140),
  about: list(1, 4, text(400)),
  curious_about: text(200),
  away_from_work: text(200),
  project: group({ name: text(40), text: text(240), link, link_text: text(40) }),
  certifications: list(1, 8, group({ name: text(50), from: text(30) })),
  links: list(1, 6, group({ name: text(20), address: link })),
  email: text(120),
  search_description: text(200),
  form_key: text(60),
});

const onHost = (host, allowed) => allowed.some((h) => host === h || host.endsWith(`.${h}`));

function checkLink(value, where, problems) {
  let url;
  try { url = new URL(value); } catch { url = null; }
  if (!url || url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.')) {
    problems.push(`"${where}" must be a full web address that starts with https://`);
  } else if (onHost(url.hostname, PHONE_HOSTS)) {
    problems.push(`"${where}" is a WhatsApp link, which would show your phone number`);
  }
}

function check(value, rule, where, problems) {
  if (value === undefined || value === null || value === '') {
    problems.push(`"${where}" is missing or empty`);
    return;
  }
  if (rule.kind === 'group') {
    if (typeof value !== 'object' || Array.isArray(value)) {
      problems.push(`"${where}" should have its own indented lines below it`);
      return;
    }
    for (const key of Object.keys(value)) {
      if (!Object.hasOwn(rule.fields, key)) problems.push(`"${where ? `${where} > ` : ''}${key}" is not a known field. Check the spelling`);
    }
    for (const [key, inner] of Object.entries(rule.fields)) check(value[key], inner, where ? `${where} > ${key}` : key, problems);
    return;
  }
  if (rule.kind === 'list') {
    if (!Array.isArray(value)) {
      problems.push(`"${where}" should be a list, with a dash at the start of each item`);
      return;
    }
    if (value.length < rule.min || value.length > rule.max) problems.push(`"${where}" needs between ${rule.min} and ${rule.max} items, but has ${value.length}`);
    value.forEach((item, i) => check(item, rule.item, `${where} > item ${i + 1}`, problems));
    return;
  }
  if (typeof value !== 'string') {
    problems.push(`"${where}" should be plain text. Try putting "double quotes" around it`);
    return;
  }
  if (rule.kind === 'link') {
    checkLink(value, where, problems);
    return;
  }
  if (value.length > rule.max) problems.push(`"${where}" is too long: ${value.length} characters, and the limit is ${rule.max}`);
  if (where !== 'form_key' && /(?:\d[\s().-]*){10,}/.test(value)) problems.push(`"${where}" seems to contain a phone number`);
}

export function readDetails(source, { requireFormKey = false } = {}) {
  const doc = parseDocument(source, { version: '1.2', schema: 'core', strict: true, uniqueKeys: true });
  const faults = [...doc.errors, ...doc.warnings];
  if (faults.length) {
    return { problems: faults.map((e) => `Line ${e.linePos?.[0].line ?? '?'}: ${e.message.split('\n')[0].replace(/ at line .*$/, '')}`) };
  }
  let details;
  try { details = doc.toJS({ maxAliasCount: 0 }); } catch { return { problems: ['The file uses an advanced YAML feature (an alias). Please use plain text'] }; }

  const problems = [];
  check(details, SHAPE, '', problems);
  if (problems.length) return { problems };

  for (const { name, address } of details.links) {
    const hosts = KNOWN_HOSTS[name.toLowerCase()];
    if (hosts && !onHost(new URL(address).hostname, hosts)) problems.push(`The ${name} link should go to ${hosts[0]}`);
  }
  if (!/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(details.email)) problems.push('"email" does not look like an email address');
  if (details.form_key !== 'TODO' && !KEY.test(details.form_key)) problems.push('"form_key" does not look like a Web3Forms key');
  if (details.form_key === 'TODO' && requireFormKey) problems.push('"form_key" is still TODO, so the contact form would not work');
  return { details, problems };
}
