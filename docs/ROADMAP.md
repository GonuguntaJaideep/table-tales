# Table Tales roadmap

Status: Phase 1 and 2 are built (dish data, diet marks, Veg/Vegan and Avoid filters, detail dialog, best-with in the picks drawer). Phase 3 (own photos, stored in the browser, background cut out on the device with U2-Net-P) is built. Phase 4 is not.
Last updated: 2026-12-01.

## Where we are

- Done: landing, Choose, Card, PNG export, night theme, click ripple, 56 cut-out food photos.
- Today a food is only `id, name, category, art, vessel`. That is enough to plate a table, not enough to describe a dish.

## Principle for everything below

Rich data, quiet screens. We store a lot about each dish, but show it in layers:

1. Tile: photo, name, diet mark (one glance).
2. Tap or hover for more: variant, one-line description, allergens, "best with".
3. Card: only what the person chose to show.

## Phase 1: a dish, not just a food

### Food and variant

"Spaghetti" is a food. "Spaghetti bolognese" is a variant. Diet, allergens and the photo belong to the variant, because they change between variants. So each tile is one concrete dish, and we can add siblings later without touching old ones.

Proposed shape (additions only; plating fields stay as they are):

| Field | Example | Notes |
|---|---|---|
| `name` | `Spaghetti Bolognese` | The title. What a person would say when craving it. See naming rules. |
| `subtitle` | `Lean beef & red lentils` | The kind: main ingredient, style or twist. 28 characters at most. |
| `fullName` | `Lean Beef Spaghetti Bolognese with Red Lentils` | The complete formal name. Used in search, alt text and the detail view. Never shown on tiles. |
| `family` | `spaghetti` | Groups variants. Later: "see other kinds". |
| `origin` | `Italy` / `Bologna` | Region or cuisine. |
| `description` | "Slow-cooked beef ragù over spaghetti." | One line, 90 characters at most. |
| `diet` | `veg`, `egg`, `non-veg`, `vegan` | See below. |
| `allergens` | `['gluten', 'milk']` | Fixed list, see below. |
| `spice` | 0 to 3 | Optional. |
| `served` | `hot`, `cold`, `room` | Optional, useful for pairing. |
| `mealTimes` | `['lunch', 'dinner']` | Optional, for later filters. |
| `bestWith` | see Phase 2 | |
| `photo` | `{ credit, source }` | Already in `credits.json`; move it onto the dish. |

### Naming: title, subtitle, full name

Tiles are about 96px wide, so a title has room for roughly 14 to 20 characters (two lines at most). Long names must be split, not squeezed.

Three levels, each for a different job:

| Level | Job | Example |
|---|---|---|
| Title (`name`) | The dish people recognise and crave. 1 to 3 words, 20 characters at most. | Spaghetti Bolognese |
| Subtitle | What makes this version different. Main ingredient, style or twist. | Lean beef & red lentils |
| Full name (`fullName`) | The complete formal name, kept for search and the detail view. | Lean Beef Spaghetti Bolognese with Red Lentils |

Rules for deciding what goes where:

1. **The craving test.** If a person said "I'm craving ___", what would they say? That is the title. Nobody craves "lean beef spaghetti bolognese with red lentils"; they crave spaghetti bolognese.
2. **Marketing and health adjectives never go in the title.** Words like lean, hearty, ultimate, creamy, light, healthy, homestyle go in the subtitle or a tag (`high-protein`, `light`).
3. **Cooking method stays in the title only when it is the identity.** "Fried egg" and "Grilled fish" keep it. "Slow-cooked", "oven-baked" and "pan-seared" move to the subtitle.
4. **"With X" clauses go to the subtitle.** "Red lentils" is an add-on, so it sits next to the protein in the subtitle.
5. **The main protein or defining ingredient goes in the subtitle when the title does not already say it.** It also decides the diet mark, so it must stay visible somewhere. Never drop a word that changes diet or allergens; show it in the subtitle and in the allergen list.
6. **No repeats.** The subtitle never repeats a word from the title.
7. **Keep the cuisine name only if it is part of the title people use.** "Butter chicken" and "Pad thai" stay whole. Do not split a dish name in half to hit the length limit.
8. **Same title, different subtitles.** Two spaghetti dishes share "Spaghetti" as a family and differ by subtitle. Their titles should still be distinct when it matters ("Spaghetti Bolognese" vs "Aglio e Olio").

Where each level shows:

- Library tile: title, with the subtitle as a second small line if it fits, and always in the detail popover.
- Picks list: title and subtitle.
- Card: title, plus subtitle if the person turns on details.
- Detail view and alt text: full name.
- Search: matches all three, so searching "lentil" still finds this dish.

Add a test that fails if a title is over 20 characters, a subtitle over 28, or a subtitle repeats a title word.

### Veg / non-veg

- Use the green-dot / brown-dot convention people in India already read at a glance, plus a clear label for accessibility (never colour alone).
- Four values rather than two: `veg`, `egg` (many people who eat veg do not eat egg), `non-veg`, and `vegan` (a subset of veg).
- Filter chips: "Veg only", "Vegan". Selecting one hides the rest of the library, and also hides non-matching suggestions in "best with".

### Allergens

- A fixed list so filters work: gluten, milk, egg, peanut, tree nut, soy, fish, shellfish, sesame, mustard (the common set in food-labelling rules).
- This is safety information, so wording matters: "Typically contains", never "contains". The recipe changes it. Add one line in the detail view: "Check with the cook; recipes vary."
- Filter: "Avoid: ..." (multi-select), which dims or hides dishes.
- Data is hand-written and reviewed by us. We do not infer allergens from photos or names.

### Things worth adding that are not obvious

- **Alt text per dish**, taken from variant and description. Photos currently have none.
- **Halal / Jain / contains alcohol** flags. Not in the first pass, but leave room (`flags: string[]`). Drinks with alcohol should be marked from day one.
- **Portion note** ("shared plate", "single serving") only if plating ever uses it.
- **Source of truth is a data file**, validated by a test that fails on unknown allergens, missing diet values and long descriptions.

### How to do it

1. Add the fields as optional, fill them for the 56 dishes in `foods.ts` (or split into `foods.data.ts`).
2. Decide each food's real variant (today's spaghetti photo looks like bolognese; confirm per photo).
3. Add the diet mark to tiles and picks, and a detail popover on tiles.
4. Add Veg and Avoid filters.
5. Show variant and diet mark on the card.

## Phase 2: Best served with

A small curated graph: each dish lists the dishes that go well with it, each with a short reason.

```ts
bestWith: [
  { id: 'garlic-bread', why: 'Mops up the sauce' },
  { id: 'red-wine',     why: 'Cuts through the richness' },
]
```

Where it shows:

- After you pick a dish, a quiet row: "Goes well with", up to 3 items, one tap to add. It respects table capacity and the diet and allergen filters.
- A "Complete my table" button that fills the remaining plates, bowls and drinks from the picks' pairings.
- Optional curated sets ("Pizza night", "Sunday brunch") that add several dishes at once.
- On the card: a small "Best with: ..." line only if the person turns it on.

Rules:

- Written by hand, never generated at runtime. Pairings are taste, so they need a person's judgement.
- Pairing is symmetrical in the UI even if stored one way, so we do not have to repeat every edge.
- A test checks every id in `bestWith` exists and that no dish lists itself.

## Daily special

One dish is picked at random each day and featured on the Choose screen.

- No backend: choose by date. The same date gives the same dish for everyone (seed a small random generator with the date), so it changes at midnight without a server.
- Never repeat the previous day's dish. Only pick dishes that have a photo.
- It must respect the diet and allergen filters, or at least be marked clearly.
- Where it sits and how it looks is decided in the redesign, not before.

## Redesign (in progress, 2026-12)

The look of every screen is being reworked, led by food photography. Light mode only for now; the dark Choose theme was removed. The landing intro keeps its dark video look.

- Heading font: Aktura (blackletter) stays for the intro video only. A new serif will be used for headings elsewhere; the font goes in `src/assets/fonts/headings/`.
- Work screen by screen: brainstorm (what is wrong, inspiration), then iterate.

## Phase 3: your own photos, no backend

Same as today's `my-photos` folder flow, made into a feature later: a person adds their own photo of a dish on their device. It stays in the browser (local storage or IndexedDB) and is used on their card. This is a good first step because it needs no accounts or servers, and it teaches us what upload UX people expect.

## Phase 4: the public library (future)

People upload photos of dishes they ate, tag the exact place, and browse each other's.

This is a different kind of product from what we have now. Today we are a static site with no accounts. A public library needs a backend and moderation, so it changes the "frontend only" constraint. It should be its own decision, not a slow drift.

### What it needs

- **Accounts** (sign in with Google or email) so uploads have an owner and can be deleted.
- **Storage and a database** for photos, dishes, places and users. A hosted backend service is the quickest route; costs scale with photos.
- **Places**: choose a place from a places search (restaurant, stall, home), not just a raw GPS point. Gives names, addresses and avoids typos.
- **Link to our dishes**: every upload attaches to a dish (family + variant) from our library, or proposes a new one.
- **Moderation**: report button, a review queue, removal tools, and rules for what is allowed. This is the largest ongoing cost.
- **Photo processing**: resize, WebP, optional background removal on upload.

### Decisions to make before building

| Topic | Question |
|---|---|
| Location privacy | Exact location is sensitive. Home or personal places must never be shown precisely. Default to a place name or neighbourhood, with exact pin only for businesses. Strip EXIF GPS from every photo on upload. |
| Consent and rights | Uploaders confirm they took the photo and grant a licence to show it. Our current Pixabay images keep their credits separately. |
| Legal | Terms, privacy policy, deleting an account removes its photos, and compliance with data-protection law where users live (including India's DPDP Act). |
| Abuse | Rate limits, spam, offensive images, fake places. Decide moderation owner and tooling first. |
| Ranking | Newest first at the start. Quality ranking can come later. |
| Cost | Storage and bandwidth grow with success. Set a free-tier ceiling. |
| Content owner | Who approves a new dish or variant: us, or the community? |

### Order

1. Phase 1 and 2 stay static and ship first.
2. Prototype the upload flow with local-only photos (Phase 3).
3. Choose a backend and write the privacy and moderation rules.
4. Private beta: invited users, one city, uploads with place tags.
5. Public library: browse by dish, by place, by map.
6. Later: collections, "cooked this" vs "ate this at", follow a person.

## Decisions made (2026-12-01)

1. Egg is its own diet mark (`egg`), separate from veg and non-veg.
2. The allergen list (gluten, milk, egg, peanut, tree nut, soy, fish, shellfish, sesame, mustard) is right for the first pass.
3. "Best served with" supports both: it suggests, and it can add items in one tap.
4. The public library starts with restaurants that have a Google Maps listing. Home-cooked dishes come later.

Note for the public library: tying uploads to Google Maps places means using Google's Places service. That has its own terms, a key and usage costs, so it must be checked before the backend work starts.

## Open questions

1. Do you want the subtitle shown on the card by default, or only when the person turns details on?
