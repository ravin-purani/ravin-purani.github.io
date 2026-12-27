// Run before every push: looks for private words in all files, all history and the finished site.
// The words are in _private/blocked-words.txt, which is never committed.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1e9 });
const list = '_private/blocked-words.txt';
if (!existsSync(list)) { console.error(`Cannot check: ${list} is missing`); process.exit(1); }
const words = readFileSync(list, 'utf8').split(/\r?\n/).map((w) => w.trim().toLowerCase()).filter((w) => w && !w.startsWith('#'));
if (!words.length) { console.error(`Cannot check: ${list} is empty`); process.exit(1); }

const problems = [];
const scan = (where, content) => words.forEach((w, i) => { if (content.toLowerCase().includes(w)) problems.push(`${where}: contains blocked word number ${i + 1}`); });

const files = git('ls-files', '--cached', '--others', '--exclude-standard').split('\n').filter((f) => f && existsSync(f));
const built = existsSync('dist') ? readdirSync('dist', { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => `${e.parentPath}/${e.name}`) : [];
for (const file of [...files, ...built]) {
  const bytes = readFileSync(file);
  scan(file, `${file}\n${bytes.toString('latin1')}`);
  if (/\.jpe?g$/i.test(file) && /Exif\0|http:\/\/ns\.adobe\.com\/xap/.test(bytes.toString('latin1'))) problems.push(`${file}: photo still has metadata`);
  if (/^(_private\/|CLAUDE\.local\.md)/.test(file)) problems.push(`${file}: private file is not ignored`);
}
scan('Git history', git('log', '--all', '-p', '--text', '--format=%an %ae %cn %ce %B'));
const history = git('log', '--all', '--name-only', '--format=').split('\n');
if (history.some((f) => /^(_private\/|CLAUDE\.local\.md)/.test(f))) problems.push('Git history: a private file was committed');
const emails = new Set(git('log', '--all', '--format=%ae%n%ce').split('\n').filter(Boolean));
for (const e of emails) if (!e.endsWith('@users.noreply.github.com') && e !== 'noreply@github.com') problems.push('Git history: a commit uses an email that is not a GitHub noreply address');

if (problems.length) { console.error(`Do not push yet:\n${[...new Set(problems)].map((p) => `  - ${p}`).join('\n')}`); process.exit(1); }
console.log(`Private check passed: ${files.length} project files, ${built.length} finished files and the full Git history.`);
