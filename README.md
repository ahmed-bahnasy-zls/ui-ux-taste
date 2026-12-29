# UI/UX Taste

A personal gallery of designs and websites I like, with notes on why each one works. It is my reference for
UI work with Claude Code. `TASTE.md` is the menu of moves the references have in common.

**Live:** https://ahmed-bahnasy-zls.github.io/ui-ux-taste/ (redeploys on every push to `main`)

```bash
npm install
npm run dev        # http://localhost:5173
```

## Adding references

Open the gallery with `npm run dev`, then:

- **A website:** copy its link and press Cmd+V anywhere on the page. Several links at once work too.
- **Screenshots:** drop them anywhere on the page, or paste one from the clipboard, then press Add. Several
  screenshots become one reference, unless you choose to add them separately.
- **Both:** with screenshots waiting, paste a link and they are saved together. Good for a site's inner pages.
- **More screenshots later:** open a reference and drop them on it.

Each one takes about 20 seconds: Chrome takes the screenshot, the colors are measured from it, and Claude writes
the title, tags, components, typography, notes and what to borrow. Open a reference to edit any of it, retake or
replace its screenshot, have the notes rewritten, or delete it.

**Publish** sends your changes to the live site by committing and pushing only the library (`images/` and the two
data files). The repo is public, so everything you publish is too. Until then it stays on your computer, where
Claude Code already sees it.

From a terminal, or from Claude Code in any project:

```bash
npm run add -- https://raycast.com
npm run add -- ~/Desktop/home.png ~/Desktop/settings.png     # one reference, two screenshots
```

### How it works

Adding and editing exist only in the local app: the live site is static. `server/` is a small API that runs inside
`npm run dev` and answers only this gallery on this computer. The notes come from the `claude` command you're
signed in to (Sonnet, about $0.03 each; set `TASTE_MODEL` to change it). It gets the screenshot and no tools, so
nothing on a web page can make it do anything else. Without it, references are saved with colors but no notes.

The data is in `src/data/designs.json` and `src/data/websites.json`, and can be edited by hand. `npm run capture`
retakes every website's screenshot, `npm run capture -- <id>` just one.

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
