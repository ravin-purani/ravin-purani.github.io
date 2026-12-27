// Looks for private words in all files, the finished site and the full Git history.
// On a computer, run it before every push. The words are in _private/blocked-words.txt, which is never committed.
// On GitHub it runs before publishing, with the words from the encrypted secret BLOCKED_WORDS.
// There it uses --files and skips the history, so an old slip cannot block every later update.
// It never prints the words, because the results on GitHub are public.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1e9 });
const filesOnly = process.argv.includes('--files');
const list = '_private/blocked-words.txt';
const source = process.env.BLOCKED_WORDS || (existsSync(list) ? readFileSync(list, 'utf8') : '');
const words = source.split(/\r?\n/).map((w) => w.trim().toLowerCase()).filter((w) => w && !w.startsWith('#'));
if (!words.length) { console.error('Cannot check for private words: the list is missing or empty'); process.exit(1); }

const problems = [];
const scan = (where, content) => { if (words.some((w) => content.toLowerCase().includes(w))) problems.push(`${where}: contains something from your private list`); };

const files = git('ls-files', '--cached', '--others', '--exclude-standard').split('\n').filter((f) => f && existsSync(f));
const built = existsSync('dist') ? readdirSync('dist', { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => `${e.parentPath}/${e.name}`) : [];
for (const file of [...files, ...built]) {
  const bytes = readFileSync(file);
  scan(file, `${file}\n${bytes.toString('latin1')}`);
  if (/\.jpe?g$/i.test(file) && /Exif\0|http:\/\/ns\.adobe\.com\/xap/.test(bytes.toString('latin1'))) problems.push(`${file}: photo still has metadata`);
  if (/^(_private\/|CLAUDE\.local\.md)/.test(file)) problems.push(`${file}: private file is not ignored`);
}
if (!filesOnly) {
  scan('Git history', git('log', '--all', '-p', '--text', '--format=%an %ae %cn %ce %B'));
  const history = git('log', '--all', '--name-only', '--format=').split('\n');
  if (history.some((f) => /^(_private\/|CLAUDE\.local\.md)/.test(f))) problems.push('Git history: a private file was committed');
  const emails = new Set(git('log', '--all', '--format=%ae%n%ce').split('\n').filter(Boolean));
  for (const e of emails) if (!e.endsWith('@users.noreply.github.com') && e !== 'noreply@github.com') problems.push('Git history: a commit uses an email that is not a GitHub noreply address');
}

if (problems.length) { console.error(`${filesOnly ? 'The website was NOT published. Remove the private details from:' : 'Do not push yet:'}\n${[...new Set(problems)].map((p) => `  - ${p}`).join('\n')}`); process.exit(1); }
console.log(`Private check passed: ${files.length} project files, ${built.length} finished files${filesOnly ? '' : ' and the full Git history'}.`);
