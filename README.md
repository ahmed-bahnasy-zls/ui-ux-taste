# UI/UX Taste

A personal gallery of designs and websites I like, with notes on why each one works. It is my reference for
UI work with Claude Code. `TASTE.md` is the short summary of the patterns.

**Live:** https://ahmed-bahnasy-zls.github.io/ui-ux-taste/ (redeploys on every push to `main`)

```bash
npm install
npm run dev        # http://localhost:5173
```

## Adding references

- **Screenshot:** drop the file into `images/`. It appears right away as "Untitled". Describe it in
  `src/data/designs.js` (key = file name): title, category, tags, palette, typography, notes, and what to borrow.
- **Website:** add an entry to `src/data/websites.js`, then run `npm run capture -- <id>` to take a 1440×1000
  screenshot with your local Chrome (`npm run capture` re-captures all of them).

## Using it with Claude Code

- Open any card and click **Copy as Claude Code prompt**: it copies the image path, palette, typography and
  what to borrow, ready to paste into a task.
- Every card has its own link (`http://localhost:5173/#<id>`).
- Point Claude Code at `TASTE.md` or the data files to apply the taste in a project.

Keyboard: `/` focuses search, `←` `→` move between cards in the detail view, `Esc` closes it.
