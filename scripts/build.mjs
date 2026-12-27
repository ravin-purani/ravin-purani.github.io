// Builds the finished website: content/details.yml + src/ -> dist/
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readDetails } from './details.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8');

const escape = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function render(template, d) {
  const parts = {
    name: escape(d.name),
    line: escape(d.line),
    curious_about: escape(d.curious_about),
    away_from_work: escape(d.away_from_work),
    project_name: escape(d.project.name),
    project_text: escape(d.project.text),
    project_link: escape(d.project.link),
    project_link_text: escape(d.project.link_text),
    email: escape(d.email),
    search_description: escape(d.search_description),
    form_key: escape(d.form_key),
    about: d.about.map((p) => `<p>${escape(p)}</p>`).join('\n        '),
    certifications: d.certifications.map((c) => `<li>${escape(c.name)} <span>${escape(c.from)}</span></li>`).join('\n          '),
    links: d.links.map((l) => `<a href="${escape(l.address)}">${escape(l.name)}</a>`).join('\n          '),
  };
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(parts, key)) throw new Error(`The template uses an unknown field: ${key}`);
    return parts[key];
  });
}

export function missingFiles(html, exists) {
  const used = [...html.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)].map((m) => m[1]);
  return [...new Set(used)].filter((path) => path !== '/' && !exists(path));
}

export function build({ requireFormKey = false } = {}) {
  const { details, problems } = readDetails(read('content/details.yml'), { requireFormKey });
  if (problems.length) return problems;

  const pages = { 'index.html': render(read('src/index.html'), details), '404.html': render(read('src/404.html'), details) };
  const dist = join(root, 'dist');
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist);
  cpSync(join(root, 'src/assets'), join(dist, 'assets'), { recursive: true });
  for (const file of ['style.css', 'contact.js']) cpSync(join(root, 'src', file), join(dist, file));
  for (const [file, html] of Object.entries(pages)) writeFileSync(join(dist, file), html);
  return Object.values(pages).flatMap((html) => missingFiles(html, (p) => existsSync(join(dist, p)))).map((p) => `The page uses a file that does not exist: ${p}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = build({ requireFormKey: Boolean(process.env.CI) });
  if (problems.length) {
    console.error('\nThe website was NOT built. The version that is online stays as it is.\nPlease fix this in content/details.yml:\n');
    for (const p of problems) {
      console.error(`  - ${p}`);
      if (process.env.GITHUB_ACTIONS) console.log(`::error file=content/details.yml::${p.replace(/%/g, '%25').replace(/\r?\n/g, ' ')}`);
    }
    process.exit(1);
  }
  console.log('Website built in dist/');
}
