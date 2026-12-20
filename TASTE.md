# My UI/UX taste

The short version of what the gallery in this repo shows. Read this before designing a page or component.
The full notes for each reference (palette, typography, what to borrow) are in `src/data/designs.js`
(my screenshots in `images/`) and `src/data/websites.js` (sites, screenshots in `images/websites/`).

## What keeps showing up

1. **Restraint first, one accent.** Most references are neutral (warm off-white, near-black, grays) with a single
   accent used only for actions and meaning: Arounda red, Borderless burgundy, Ashworth lime, Nexus mint, Linear indigo.
2. **Warm neutrals instead of pure white/black.** Cream and paper backgrounds (`#FAF6F1`, `#F3F1EC`, `#EDEAEA`) and warm
   near-blacks (`#1A1814`, `#2C1C1C`, `#08090A`, charcoal `#1B1B1B`) rather than `#FFF` / `#000`.
3. **Type does the work.** Big display headlines with tight tracking; small, calm body text. Two strong directions:
   - *Editorial serif*: Playfair or Instrument Serif headlines, with one **italic, accent-colored phrase** (Borderless, Legalite).
   - *Precise grotesk*: Inter / Geist / Helvetica, medium weight, negative letter-spacing (Linear, Vercel, Ashworth).
4. **Monospace for metadata.** Uppercase, tracked mono labels and eyebrows ("01 — THE FIRM"), and mono numbers in dashboards.
5. **Show the real product.** Real UI, code or data as the hero visual instead of abstract illustration (Stripe, Clerk, Attio, Tailwind).
6. **Big numbers as proof.** Stats rows with a large number and a short muted label: 96%, 150+, 4,200+.
7. **Bento and nested cards.** Tiles in a frame (Justserv), gray outer frame with a white inner panel (monochrome dashboard).
8. **Hairlines over heavy shadows.** 1px borders, soft layered shadows only for floating elements.
9. **Pills.** Pill buttons, pill filters, a pill CTA with an arrow-in-circle (Ashworth), a pill search bar (Airbnb).
10. **Dashboards stay calm.** Monochrome or two-color charts, color only for status (green up, amber pending).

## Avoid

- Rainbow palettes and gradients everywhere: one gradient, on one word or one card, at most.
- Pure `#000` on pure `#FFF` with no warmth.
- Generic stock illustrations when the product itself could be shown.
- Emoji as icons.
