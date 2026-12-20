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

The `ui-taste` skill (`skills/ui-taste/`) connects the gallery to Claude Code. For UI work it picks 2-3
references that fit the task, opens their screenshots (and, for websites, the plugin's measured spec), and
writes a short taste brief: references, the 1-3 moves to borrow, palette, type and layout. The design skills
(frontend-design, ux-ui-agent-skills) then build to that brief.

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
