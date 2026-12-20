---
name: ui-taste
description: The user's personal UI/UX taste library, design screenshots and websites they like, each with notes, palette, typography, components and the moves worth borrowing. Use it for ANY UI work, building or redesigning a page, screen, landing page, dashboard or component, restyling something to look better or more premium, or choosing colors, type or layout. Load it before the design plan, alongside frontend-design or the ux-ui-agent-skills design skills (design-screen, design-component, data-dashboard, redesign, image-to-code, apply-aesthetic). Also use it when the user mentions their taste, references or gallery, or wants to add a screenshot or website to the library.
argument-hint: <what you are building, e.g. "pricing card for a legal SaaS">
allowed-tools: Read(~/Documents/zls/my_ui_ux_taste_project/**) Read(~/.claude/plugins/cache/ux-ui-agent-skills/**) Bash(sips *) WebFetch(domain:raw.githubusercontent.com)
---

# UI taste

The user keeps a gallery of designs they like, each annotated with why it works. Use it to set the
direction for UI work, so the result reflects their taste instead of the average of every website.

This skill decides **direction**: which references, which moves, which palette and type. It does not
replace the process skills. frontend-design (creative process) and ux-ui-agent-skills (tokens, the
eight states, accessibility, gates) still run; this skill hands them the direction they build to.

**What is being built:** $ARGUMENTS (if empty, take it from the conversation).

## Where the library lives

The repo is `~/Documents/zls/my_ui_ux_taste_project` (`~` is the user's home folder; expand it
for file tools).

| File | What it holds |
|---|---|
| `TASTE.md` | Principles that hold everywhere, the menu of moves with the references that use them, and the generated-UI defaults to watch for. Read it every time. |
| `src/data/designs.js` | The screenshots, keyed by file name in `images/`: title, category, tags, components, palette, type, notes, and `steal` (the moves worth borrowing). |
| `src/data/websites.js` | The websites: the same fields plus `url`, a screenshot at `images/websites/<id>.png`, and `library`, the name of a full measured spec in the ux-ui-agent-skills plugin. |

If the folder isn't there (another machine, a cloud session), fetch the same paths from
`https://raw.githubusercontent.com/ahmed-bahnasy-zls/ui-ux-taste/main/`. Don't use the live gallery
site: it's a JavaScript app and fetches as an empty page.

## 1. Pick 2-3 references

Read `TASTE.md` and both data files, then choose on two axes:

- **What it is.** Match `category` for pages and screens, and `components` for a single component
  (a KPI card, a pricing table, a nav, a form). A component often lives inside a page reference, so
  search `components` across both files.
- **What it's for.** Match the subject, the audience and the one mood adjective the result has to
  earn against `tags` and `notes`.

Prefer references that fit the subject over ones that are merely attractive. If nothing fits well,
say so, pick the nearest, and lean on the principles in `TASTE.md` and the host skill's own
archetypes.

## 2. Look at them

The notes are a summary; the screenshots are the reference. Open each chosen image with Read.

- Full-page shots are very tall and get scaled down. To study one section, crop it into the
  scratchpad first, then open the crop:
  `sips -s format png --cropToHeightWidth <h> <w> --cropOffset <y> 0 <image> --out <scratchpad>/crop.png`
  (get the size with `sips -g pixelWidth -g pixelHeight <image>`). Run one plain `sips` command
  per image: loops and shell variables are refused by the permission check.
- For a website, also read its spec:
  `~/.claude/plugins/cache/ux-ui-agent-skills/ux-ui-agent-skills/<version>/design-systems/library/<library>/DESIGN.md`
  (use the highest version installed). The YAML front matter has the measured colors, type, radius
  and spacing; the prose says how they're used.

Write down what you actually see: palette, type, spacing rhythm, radius and depth, layout, and the
one move that makes it memorable.

## 3. Write the taste brief, before any UI code

Put this in your reply before any markup, file or tool call that produces UI:

```
Taste brief
Reference anchor: <title> (<image file or url>) and why it fits; 1-2 more
Borrow:           1-3 specific moves, each with the reference it comes from
Leave behind:     what not to take (imagery, logos, copy; moves that don't suit this brief)
Domain:           the subject
Audience & tone:  who it's for; calm or energetic, premium or utilitarian
Mood:             the one adjective the result has to earn
Palette:          4-6 named hex values with roles (surface, text, muted, accent, line)
Type:             families and roles; the jump from body to display
Layout family:    the section sequence or component structure, a small ASCII sketch, alignment
Motion depth:     none | subtle feedback | one orchestrated moment
```

It is shaped to fit the host skill, so nothing gets planned twice:

- **frontend-design:** this is its design plan (color, type, layout, principles). Run its review pass
  on it, revise whatever reads as generic, then build.
- **design-screen / apply-aesthetic:** it contains every Brief Inference field. Reference anchor is
  the chosen references, plus the `library` spec when a website was chosen.
- **design-component:** Borrow and Palette set the visual treatment; the skill still owns anatomy,
  the eight states and accessibility.
- **redesign:** this is its Direct step.
- **image-to-code:** pass the chosen screenshot's path as its reference.

## 4. Rules

- **The brief's own words win.** If the user, the ticket or the brand pins down a direction, follow
  it and use the references only for what is left open.
- **An existing product keeps its system.** Unless the task is a redesign, keep the app's theme,
  tokens and components. References shape composition, hierarchy and detail, not a new palette.
- **Borrow moves, not pages.** 1-3 moves per build. Spend the boldness in one place.
- **Name deliberate defaults.** Several of the user's references use moves that are also generated-UI
  defaults (listed at the end of `TASTE.md`). Use one only when the chosen reference uses it and it
  suits this brief, and name it under Borrow, so frontend-design treats it as the brief's direction
  rather than a default to remove.
- **Match the system, not the pixels.** Never copy a reference's photos, logos or copy.
- **Accessibility and the gates beat taste.** A reference color that fails contrast gets adjusted;
  say which values changed.

## 5. Compare after building

Screenshot the result and look at it next to the reference images. Did the borrowed moves land?
Does it read as its own design rather than a copy? Is anything generic left? Fix it, then run the
host skill's critic.

## Adding to the library

When the user wants to save a new reference:

- **Screenshot:** copy it into `images/`, look at it, then add an entry to `src/data/designs.js`
  keyed by the file name, with every field the other entries have.
- **Website:** add an entry to `src/data/websites.js`, then run `npm run capture -- <id>` in the
  repo. Set `library` when the ux-ui-agent-skills plugin has a spec for it
  (`python3 <plugin>/scripts/design_systems.py search <name>`).
- If the new reference brings a move worth reusing, add it to `TASTE.md` under the right heading.
- Then offer to commit and push; the live gallery redeploys on every push to `main`.
