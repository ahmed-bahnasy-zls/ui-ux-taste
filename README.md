# UI/UX Taste

A personal gallery of designs and websites I like, with notes on why each one works. It is my reference for
UI work with Claude Code. `TASTE.md` is the menu of moves the references have in common.

**Live:** https://ahmed-bahnasy-zls.github.io/ui-ux-taste/ (redeploys on every push to `main`)

```bash
npm install
npm run dev        # http://localhost:5173
```

## Adding references

- **Screenshot:** drop the file into `images/`. It appears right away as "Untitled". Describe it in
  `src/data/designs.js` (key = file name): title, category, tags, components, palette, typography, notes,
  and what to borrow.
- **Website:** add an entry to `src/data/websites.js`, then run `npm run capture -- <id>` to take a 1440×1000
  screenshot with your local Chrome (`npm run capture` re-captures all of them). Set `library` to the
  site's spec name in the ux-ui-agent-skills plugin, if it has one.
- A new move worth reusing goes into `TASTE.md`.

Or ask Claude Code to do it from any project: "add this screenshot to my taste library".

## Using it with Claude Code

The `ui-taste` skill (`skills/ui-taste/`) connects the gallery to Claude Code. For UI work it:

1. loads the design skills that fit (frontend-design and the ux-ui-agent-skills ones), so you don't have to
   name them;
2. picks 2-3 references and looks at them: the screenshots, the plugin's measured spec for websites, and a
   site's live page (pricing, sign-up, docs) when the homepage screenshot doesn't show what's needed;
3. writes a short taste brief (references, the 1-3 moves to borrow, palette, type, layout) that the design
   skills build to.

Ask for several options and you get one brief per option, each built on different references, shown side by
side before anything is built. Claude Code asks once before loading the skill (it pre-approves reading this
folder), and before the first live-page capture in a session.

To look at any page yourself: `node scripts/capture-sites.mjs --url <url> --out <file.png> [--height 1600]`.

**Set up on a machine** (run in this folder):

```bash
ln -s "$PWD/skills/ui-taste" ~/.claude/skills/ui-taste
```

Optionally, add this to `~/.claude/CLAUDE.md` so it loads for every UI task:

```markdown
For any UI work (building or redesigning a page, screen or component, or choosing colors, type or layout),
load the `ui-taste` skill before planning the design.
```

**Day to day:**

- New page or component: just ask. Force it with `/ui-taste pricing card for a legal SaaS`.
- Redesign: `/ux-ui-agent-skills:redesign` plus "take the direction from ui-taste".
- Match one reference: `/ux-ui-agent-skills:image-to-code images/<file>`.
- Quick one-off: open a card and click **Copy as Claude Code prompt**.

Every card has its own link (`#<id>` on the gallery URL). Keyboard: `/` focuses search, `←` `→` move
between cards in the detail view, `Esc` closes it.
