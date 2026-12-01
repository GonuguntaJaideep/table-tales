# Redesign: Choose (start and all-foods)

Status: direction agreed, not built. 2026-12-01.

## What is wrong today (your notes)

1. Start page and all-foods page look like two different products, so there is no feeling of moving within one place.
2. All-foods page: the top-left is crowded (heading, body text, capacity legend, category chips, nav all piled up).
3. Food tiles: too much empty tile; you see the square, not the food.
4. Start page: everything is squeezed into the centre; body text adds nothing; chips are too close to the search bar; suggestions are not visual enough.

## Decisions

- **One page that scrolls** (not two screens). Headline and search at the top, then big photo suggestions, then the full grid under them.
- **Pure white ground.** Food cut-outs float on white with a faint shared shadow, like the card.
- **Light mode only.** Landing intro keeps its dark video look.
- Heading serif: waiting for the font in `src/assets/fonts/headings/`.

## References (from Refero)

| Take | From | Why |
|---|---|---|
| Big welcome line, search directly under it, then filter chips and the grid, all on one page | Julienne "Discover" | Exactly the structure we chose |
| Photo first, no tile fill, title and one line of detail under the picture | Instacart "Curated recipes" (NYT Cooking) | Food fills the tile, text is secondary |
| Rounded, edge-to-edge photo tiles, nothing else on them | Airbnb food gallery | Shows how little chrome a photo grid needs |
| Quiet serif headings, tiny sans labels, white ground, photos carry the colour | Kinfolk, Art + Commerce | The mood of "premium but balanced" |

Not taking: the heavy left rails and maps of delivery apps, dense footers, and coloured promo banners.

## Layout sketch (desktop)

```
[ Table Tales ]                                   [ Clear ]   [ Your picks (3) ]

                  What are you craving?                      <- serif, one line
              [  search foods and drinks            ]         <- wide, calm, lots of air

                          (more space)

        Today's special        Try one of these               <- 4 to 5 large photos, name under each
        [photo]  [photo] [photo] [photo] [photo]

  All  Mains  Fast food  Asian  Sweet  Snacks  Fresh  Drinks   <- one quiet row, sticks under the search when scrolling

  [photo] [photo] [photo] [photo] [photo] [photo]               <- no tile fill; name under each
  Spaghetti  Steak  ...
```

- **Header:** logo left, picks button right. The picks button replaces the sliding side panel and shows a count.
- **Table capacity** moves out of the top: it appears inside the picks drawer ("2 of 3 plates") and only warns when something is full.
- **Body text removed.** The headline is the only sentence.
- **Search:** stays visible (sticky) once you scroll, so it is the same bar on every part of the page.
- **Tiles:** photo about 1.5 times bigger than today, no background or border, name underneath, small badge when picked. Hover or focus: photo lifts a little.
- **Suggestions:** large photos with names, no card. Includes today's special first.

## How we iterate

1. Round 1: build the whole page in the real app with real photos.
2. I take screenshots at desktop, tablet and phone widths and show you.
3. You mark what you like and don't, I change it. Repeat, a few rounds.
4. We lock tokens (colours, type sizes, spacing) once it feels right, then do the Card and Landing screens the same way.

## Open for you

- Picks: a drawer from the right, or a bottom bar on phones and a drawer on desktop?
- How many suggestion photos, and are they random, curated, or "popular"?
- Does "Today's special" get its own larger tile?
