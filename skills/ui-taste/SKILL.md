---
name: ui-taste
description: The user's personal UI/UX taste library, design screenshots and websites they like, each with notes, palette, typography, components and the moves worth borrowing. Use it for ANY UI work, building or redesigning a page, screen, landing page, dashboard or component, restyling something to look better or more premium, asking for several design options or mockups, or choosing colors, type or layout. Load it before the design plan, alongside frontend-design or the ux-ui-agent-skills design skills (design-screen, design-component, data-dashboard, redesign, image-to-code, apply-aesthetic). Also use it when the user mentions their taste, references or gallery, or wants to add a screenshot or website to the library.
argument-hint: <what you are building, e.g. "pricing card for a legal SaaS">
allowed-tools: Read(~/Documents/zls/my_ui_ux_taste_project/**) Read(~/.claude/plugins/cache/ux-ui-agent-skills/**) Bash(sips *) WebFetch(domain:raw.githubusercontent.com)
---

# UI taste

The user keeps a gallery of designs they like, each annotated with why it works. Use it to set the
direction for UI work, so the result reflects their taste instead of the average of every website.

This skill decides **direction**: which references, which moves, which palette and type. The design
skills own the process: tokens, the eight states, accessibility, checks. Load them yourself in step 1;
don't wait for the user to name them.

**What is being built:** $ARGUMENTS (if empty, take it from the conversation).

## Where the library lives

The repo is `~/Documents/zls/my_ui_ux_taste_project` (`~` is the user's home folder; expand it
for file tools).

| File | What it holds |
|---|---|
| `TASTE.md` | Principles that hold everywhere, the menu of moves with the references that use them, and the generated-UI defaults to watch for. Read it every time. |
| `src/data/designs.json` | The screenshots, keyed by file name in `images/`: title, category, tags, components, palette, type, notes, and `steal` (the moves worth borrowing). |
| `src/data/websites.json` | The websites: the same fields plus `url`, a screenshot of the homepage's first screen at `images/websites/<id>.png`, and `library`, the name of a full measured spec in the ux-ui-agent-skills plugin. |

Any entry can also have `moreImages`: further screenshots of the same design, in `images/more/`. Entries with an
`added` date are newer than the rest, so they say most about the user's current taste.

If the folder isn't there (another machine, a cloud session), fetch the same paths from
`https://raw.githubusercontent.com/ahmed-bahnasy-zls/ui-ux-taste/main/`. Don't use the live gallery
site: it's a JavaScript app and fetches as an empty page.

## 1. Load the design skills

Before anything else, load the ones that fit with the Skill tool. Skip any this session doesn't list.

| The work | Load |
|---|---|
| Any UI work | `frontend-design` (its listed name may carry a plugin prefix) and `ux-ui-agent-skills:design-doctrine` |
| A page or screen | `ux-ui-agent-skills:design-screen` |
| One component | `ux-ui-agent-skills:design-component`, then `ux-ui-agent-skills:design-code` for the code |
| A dashboard or dense data screen | `ux-ui-agent-skills:data-dashboard` |
| A named look or brand to apply | `ux-ui-agent-skills:apply-aesthetic` |

Three ux-ui-agent-skills skills only the user can start: `redesign`, `image-to-code` and `critique`.
Don't try to load them. When restyling existing UI that the user didn't start with
`/ux-ui-agent-skills:redesign`, keep its essentials yourself: look at the current page first; change
tokens, then type and spacing, then states; keep routes, data and behavior unchanged. Mention once that
the user can start those skills by typing them.

The taste brief in step 4 doubles as their plan (frontend-design's design plan, design-screen's Brief
Inference), so nothing gets planned twice.

## 2. Pick the references

Read `TASTE.md` and both data files, then choose 2-3 references on two axes:

- **What it is.** Match `category` for pages and screens, and `components` for a single component
  (a KPI card, a pricing table, a nav, a form). A component often lives inside a page reference, so
  search `components` across both files.
- **What it's for.** Match the subject, the audience and the one mood adjective the result has to
  earn against `tags` and `notes`.

A website's catalog entry only describes its homepage's first screen; the site itself usually has
more, such as pricing, docs or sign-up pages. Pick a website for what its live site shows, and look at
the right page in step 3.

Prefer references that fit the subject over ones that are merely attractive. If nothing fits well,
say so, pick the nearest, and lean on the principles in `TASTE.md` and the design skills' own
archetypes. Asked for several options? Read "Several options" below before picking.

## 3. Look at them

The notes are a summary; the screenshots are the reference. Open each chosen image with Read,
including its `moreImages`.

- **Tall full-page shots** get scaled down. To study one section, crop it into the scratchpad first,
  then open the crop:
  `sips -s format png --cropToHeightWidth <h> <w> --cropOffset <y> 0 <image> --out <scratchpad>/crop.png`
  (get the size with `sips -g pixelWidth -g pixelHeight <image>`). Run one plain `sips` command per
  image: loops and shell variables are refused by the permission check.
- **Website specs.** For a website, also read
  `~/.claude/plugins/cache/ux-ui-agent-skills/ux-ui-agent-skills/<version>/design-systems/library/<library>/DESIGN.md`
  (use the highest version installed). The YAML front matter has the measured colors, type, radius
  and spacing; the prose says how they're used.
- **Live pages.** A website's screenshot shows only its homepage's first screen. When the work has its
  own page on a chosen website (pricing, sign-up or login, docs, settings, a dashboard), capture that
  page and look at it before writing the brief; don't settle for the homepage. Do the same for a
  section further down a page. One command per page, then open the PNG:
  `node ~/Documents/zls/my_ui_ux_taste_project/scripts/capture-sites.mjs --url <url> --out <scratchpad>/<name>.png --height 1600`
  Only capture pages on a listed website's own domain, or a URL the user gave you. Browser tools,
  where this session has them, work too. If the capture is refused or fails, say so and carry on with
  the screenshot and the spec.

Write down what you actually see: palette, type, spacing rhythm, radius and depth, layout, and the
one move that makes it memorable.

## 4. Write the taste brief, before any UI code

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

Then hand it to the skills you loaded:

- **frontend-design:** this is its design plan. Run its review pass on it, revise whatever reads as
  generic, then build.
- **design-screen / apply-aesthetic:** it holds every Brief Inference field. Reference anchor is the
  chosen references, plus the `library` spec when a website was chosen.
- **design-component / design-code:** Borrow and Palette set the visual treatment; those skills own
  anatomy, the eight states, accessibility and the code.
- **A user-started `redesign`:** this is its Direct step. **A user-started `image-to-code`:** pass the
  chosen screenshot's path as its reference.

## Several options

When the user asks for more than one look:

- Write one taste brief per option, each with a different Reference anchor. Options must differ in
  palette and type or in layout family, not just in spacing or card shapes.
- Unless the user says otherwise, make one option a refresh within the product's current design
  system and the others new directions.
- Every option uses the real content: the page's actual fields, actions and data, read from the code.
- Show the options side by side, each labeled with its name, Reference anchor and Borrow line, and let
  the user pick. Build only the chosen one in the codebase.
- If the user asks for a canvas, make the mockups as a design canvas: in the Claude app, call the
  artifacts `guide` tool with intent `design` and follow what it says. Otherwise make one local HTML
  page with the options side by side and open it in the browser. Mockups never change the app's code.

## 5. Rules

- **The brief's own words win.** If the user, the ticket or the brand pins down a direction, follow
  it and use the references only for what is left open.
- **An existing product keeps its system.** Unless the task is a redesign or the user asked for new
  looks, keep the app's theme, tokens and components. References shape composition, hierarchy and
  detail, not a new palette.
- **Borrow moves, not pages.** 1-3 moves per design. Spend the boldness in one place.
- **Name deliberate defaults.** Several of the user's references use moves that are also generated-UI
  defaults (listed at the end of `TASTE.md`). Use one only when the chosen reference uses it and it
  suits this brief, and name it under Borrow, so frontend-design treats it as the brief's direction
  rather than a default to remove.
- **Match the system, not the pixels.** Never copy a reference's photos, logos or copy.
- **Accessibility and the checks beat taste.** A reference color that fails contrast gets adjusted;
  say which values changed.

## 6. Compare after building

Screenshot the result and look at it next to the reference images. Did the borrowed moves land?
Does it read as its own design rather than a copy? Is anything generic left? Fix it, then get a
critic's view: start the `ux-ui-agent-skills:design-critic` agent yourself (`/critique` is only for
the user to type).

## Adding to the library

When the user wants to save a website or screenshots, run this in the repo, one reference at a time:

`npm --prefix ~/Documents/zls/my_ui_ux_taste_project run add -- <link> <image files>`

Give it a link, one or more image files (absolute paths), or both. Several images become one reference. It takes
the screenshot, measures the colors, links the plugin's spec, writes the notes and saves everything, in about 20
seconds. It prints the entry: check it against the image, and correct it in the JSON file if something is wrong.
If it says the site couldn't be captured, ask the user for a screenshot.

- To edit or delete by hand, tell the user the gallery does it: `npm run dev`, open the reference, Edit.
- If the new reference brings a move worth reusing, add it to `TASTE.md` under the right heading.
- Then offer to commit and push; the live gallery redeploys on every push to `main`.
