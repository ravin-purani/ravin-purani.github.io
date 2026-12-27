# Personal website of Ravin Purani

This file is public. Do not put anything private in it.

## Requirements (change only if Ravin says so)

- A minimalist, modern personal website at `ravinpurani.co.in`, with `www` redirecting to it.
- A personal home on the web, not a job-hunting site. Lead with the person and keep the work section short.
- No recurring cost except the domain: no database, backend or paid plan.
- Hosted on GitHub Pages from the public repo `ravin-purani.github.io`.
- Ravin can edit his personal details in one simple, clearly labelled file on GitHub's website.
- Ravin is new to website hosting. Explain each step in plain words before doing it.

## Safety

- Ask before installing anything, pushing to GitHub or changing a GitHub setting.
- Use only the personal GitHub account `ravin-purani`. Before any push, check the active account and this repo's commit email.
- Commit only with the GitHub noreply address set for this repo. Never use the computer's default Git email.
- Everything committed is public. Keep out phone numbers, home address, employer and client names, and original photos.
- Describe the employer only as "a multinational IT company".
- Private material belongs in `_private/`, which Git ignores.
- Never invent facts about Ravin. Use a visible TODO until he answers.

## Design

Approved by Ravin on 27 December 2026. Do not change the look without asking.

- One page. Warm colours, rounded tiles, Outfit typeface. Name and one line first, photo beside it.
- Photo background "Chip": the photo sits in a dark chip with circuit lines running out and small moving signals.
- Under the name: a "Say hello" button, then links to LinkedIn, GitHub, Instagram and Facebook. No WhatsApp, because it shows a phone number.
- Sections in order: A little about me, Curious about, Away from work, Buckspense, Certifications.
- Text sizes: name, line under it, section headings, and one size for all other text.
- Colours: page #fdeee5, ink #3b1d12, orange #c4400f, chip background #f6c3a8. Sections in order: #fddbc9, #d2e6f3, #ede3c4, #d2eade, #f9dade; equally light, each used once.
- Tone: positive, first person, plain words. No CV-style lists of skills, awards or job history.
- Certifications: AWS AI Practitioner, AWS Cloud Practitioner, ISTQB Foundation Level. Leave out expired ones.

## Build

- `content/details.yml` is the only file Ravin edits. `scripts/build.mjs` checks it and builds `dist/` from `src/`. The one dependency is `yaml`.
- `.github/workflows/publish.yml` builds and publishes only `dist/` on every push to `main`. A failed build leaves the old site online.
- "Say hello" opens the contact form, which sends through Web3Forms with a key used only by this site. Without JavaScript it is an email link.
- The circuit signals stop within 5 seconds for accessibility and play again on hover.
- Preview with `npm run preview`. Before every push, run `npm test` and `node scripts/check-private.mjs`.
- Tests use `test/sample-details.yml`, never the live details, so that ordinary edits cannot fail them.
