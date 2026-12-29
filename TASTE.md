# My UI/UX taste

My references, distilled. This is a menu, not a rulebook: for each piece of work, pick the 2-3
references that fit the subject, borrow 1-3 of their moves on purpose, and leave the rest.

- Every reference, with palette, typography, components and notes: `src/data/designs.json`
  (screenshots in `images/`) and `src/data/websites.json` (websites, screenshots in `images/websites/`).
- Each website also has a full measured spec in the ux-ui-agent-skills plugin, named by its `library` field.
- The `ui-taste` skill in `skills/ui-taste/` is how Claude Code uses all of this.

## What holds everywhere

1. **One thing leads.** Each design gets one memorable move; everything around it stays quiet.
2. **Neutrals carry the page, one accent does the work.** The accent marks actions and meaning, never decoration.
3. **Type is the design.** A real display scale against calm body text; the headline treatment is part of the look.
4. **Show the real thing.** Product UI, real data and real photography of the subject instead of generic illustration.
5. **Flat by default.** Hairlines and surface changes separate things; shadows only for what floats.
6. **Calm data.** Charts in one or two colors plus gray; color only for status.
7. **Choose the neutral on purpose.** My references span warm cream (Borderless, Legalite), cool gray
   (Verdicta, Smith Legal), deep green (Ashworth, Justserv), charcoal (Nexus) and black (Linear, Vercel,
   Framer). Pick the one the subject calls for; none of them is the default.

## Moves to borrow

Each move names the references that do it. **Caution** marks moves that are also common
generated-UI defaults (see the last section): use those only when the chosen reference does it and
the brief suits it, and name it in the plan as a deliberate choice.

### Color

- **Monochrome, color only for meaning.** Black, white and grays; green only for positive change.
  *Monochrome sales dashboard, shadcn, Attio, Vercel.*
- **Deep teal with a lime highlight.** #0E4D45 with #D7F25C on an off-white page. *Ashworth.* Confident, modern trust.
- **Cream and burgundy.** #FAF6F1 with #7A1424. *Borderless Legal.* Editorial and human.
  **Caution:** cream + serif + warm accent is the most common generated look; earn it with real editorial structure, not just the colors.
- **Black-and-white photography with one warm accent.** Orange #E2631E only on icons and buttons. *Legal Services NYC.*
- **Earthy brand palette.** Rust, chocolate and bone. *Wisdom.* Heritage and craft.
- **One expressive gradient, used once.** *Stripe* (a ribbon), *AGG* (one word, one card). Everything else restrained.
- **A tinted wash across a whole dashboard.** Soft yellow gradient, charcoal for selected states. *Homies Lab.*
- **Charcoal with a muted mint.** #1B1B1B with #6FB59A. *Nexus.* Dark without the near-black + acid-accent cliche.
- **Navy as the active state.** One solid navy card among light ones. *Verdicta.*
- **A glow instead of a gradient.** A soft radial glow behind the headline or the product. *Mercury, Vercel, Framer.*

### Type

- **Editorial serif display with a clean sans body.** *Borderless (Playfair), Legalite, Legal Services NYC, Brian Anderson.*
- **Precise grotesk, medium weight, tight tracking at large sizes.** *Linear, Vercel, Ashworth, Framer, Attio, Clerk.*
- **Light-weight display.** Calm big headings and KPI numbers. *Govera, Homies Lab, Mercury.*
- **Heavy uppercase headline.** *Smith Legal Group.*
- **Statement in ink, detail in a muted tone.** One sentence dark, the next lighter, in the same headline. *Stripe.*
- **Upright and italic in one headline.** *Legalite, Borderless.*
  **Caution:** accenting one word or phrase is a known generated tell; only when the brand voice needs it, once per page.
- **Two-tone headings, white plus the accent.** *Nexus.* **Caution:** same as above.
- **Monospace for numbers.** Tabular digits in data views. *Monochrome sales dashboard.*
  **Caution:** mono for small labels everywhere is a default; use it where digits need to line up.

### Layout and composition

- **Bento tiles inside a dark frame.** *Justserv.*
- **Full-bleed photo with the type set right on it, stats anchored in a corner.** *Brian Anderson.*
- **A cut-out image fading into the background, with a floating data card on top.** *Smith Legal Group, Legal Services NYC.*
- **A badge on a color block overlapping the hero photo.** *Ashworth.*
- **Alternating section bands.** Light, tinted, dark, brand color. *Borderless full page, Legal Services NYC full page.*
- **Flat color tiles for stats instead of cards.** *Ashworth.*
- **Nested panels.** A gray frame holding a white inner panel. *Monochrome sales dashboard.*
- **Product UI as the illustration.** *Stripe, Clerk, Attio, Linear, Tailwind, Framer.*
- **A giant faded wordmark in the footer.** *Ashworth.*
- **One concept carried through the whole site.** *PostHog* (the site is a desktop OS).
- **Search as the main control.** A pill search bar above image-first cards. *Airbnb.*

### Components and details

- **Filter pills with one accent for the active one.** *Govera.*
- **The active card in solid brand color among light cards.** *Verdicta process cards, Legal Services NYC values grid.*
- **Hairline components with complete states and almost no color.** *shadcn.*
- **Social proof as an avatar stack plus one big number.** *Smith Legal Group, Verdicta.*
- **Stats and logos sharing one hairline grid.** *Clerk.*
- **An email field and its button merged into one pill.** *Mercury.*
- **Chunky buttons with a hard bottom edge.** *PostHog.*
- **Rotated, scattered pills as decoration.** *Justserv.*
- **Colored square icons for content types.** *LMS dashboard.*
- **A pill button with an arrow in a circle.** *Ashworth.*
  **Caution:** an arrow on every button is a default; keep it to the one primary action.
- **Numbered steps.** *Borderless "how it works", Verdicta process.*
  **Caution:** only for content that really is a sequence.

### Data and dashboards

- **A KPI row: label, big number, small delta.** *Monochrome sales dashboard, Homies Lab.*
- **A pixel-grid bar chart.** *Monochrome sales dashboard.*
- **Charts in one or two colors plus gray.** *Homies Lab, LMS dashboard.*
- **Tables with generous row height, small text and strong weight contrast.** *Attio, Monochrome sales dashboard.*
- **Gauge, leaderboard and progress bars for goals.** *LMS dashboard, Homies Lab.*

## Generated-UI defaults to watch for

These show up in AI-generated designs whatever the subject (collected from the frontend-design skill
and the ux-ui-agent-skills taste rules). Several of my references use some of them. Borrowed on
purpose from a specific reference, they're fine; showing up by default, they're defects.

- A warm cream background with a high-contrast serif and a terracotta or clay accent.
- A near-black background with a single acid-green or vermilion accent.
- Content chopped into identical rounded cards with the same soft shadow; gradient washes as decoration.
- A tracked ALL-CAPS eyebrow above every heading, meta strings joined with middle dots, labels like
  "WORD — fragment", monospace for small labels, and an arrow appended to every link and button.
- One word in a headline set in italic, bold or a different color.
- 01 / 02 / 03 markers on content that isn't a sequence.
- A rainbow of accents, or a colored strip down one side of a card.
- Em-dashes and filler ("elevate", "seamless", "unlock") in UI copy, and emoji as icons.
