# ravinpurani.co.in

The personal website of Ravin Purani.

## Change the details on the website

1. Open [`content/details.yml`](content/details.yml) on GitHub and select the pencil icon.
2. Change the words, then select **Commit changes**.
3. Open the **Actions** tab. A green tick means the new version is online, usually within a few minutes.

A red cross means nothing was published and the old version is still online. Open the failed run to see what to fix.

**Everything here is public, including old versions.** Never add a phone number, home address, or employer or client names. A check keeps known private words off the website, but the edit itself is still visible on GitHub.

## Work on the website on a computer

```text
npm ci                            install the one tool it needs
npm run preview                   see the site at http://localhost:4173
npm test                          check that mistakes in the details are caught
node scripts/check-private.mjs    look for private information before every push
```

The font is [Outfit](https://github.com/Outfitio/Outfit-Fonts), under the SIL Open Font License.
