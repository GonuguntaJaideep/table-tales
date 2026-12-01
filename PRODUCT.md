# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
People who want to show friends what they are craving right now, and who would enjoy making that moment into something shareable. They use it in a short, playful session, usually on a phone or laptop, and send the result through chat or social. The builder is a product designer learning AI-assisted development, so the project is also a showcase of craft.

## Product Purpose
Table Tales lets someone pick the foods and drinks they are craving from a library, see them plated on one fixed table with preset utensils, add one optional short note, and export the result as an image card with the food details. Success for the product is that the polish, motion and details reflect well on the builder's design work; a finished, shared card is the user's outcome inside that.

## Positioning
Not a recipe, ordering or review app: it turns a craving, in the moment, into a single beautiful card. (Inferred from the product brief; not separately confirmed.)

## Operating Context
Runs entirely in the browser and is published as a static site on GitHub Pages (https://gonuguntajaideep.github.io/table-tales/). The flow has three screens: a landing page, a Choose screen (library, picks and table capacity) and a Card screen (plated table scene, note and PNG export, 1080x1350).

## Capabilities and Constraints
- The card has exactly three text parts: a small heading ("Right now, I'm craving"), an auto-written extravagant sentence listing the food, and one optional note. The note is the only text input.
- Plating rules are fixed in code (3 plates, 3 bowls, 4 drinks, up to 4 of each food; hearty foods take two portions of a plate).
- Food art is emoji for prototyping only. Final art will be real food images, so art must stay swappable.
- Frontend-only: no backend, accounts or database. Cutlery choice, real vessel art and multiple diners are later versions, not undecided product facts.
- Planned, not built: richer dishes (variant, description, veg/non-veg, allergens), "Best served with" pairings, and later a public photo library with place tags. The public library needs a backend and moderation, so it would change the frontend-only constraint. See `docs/ROADMAP.md`.
- Stack: React 19, TypeScript, Vite, Zustand, plain CSS with design tokens. No new dependencies without asking.

## Brand Commitments
- Name: Table Tales.
- The landing media is final: the looping background video, the soundtrack (final_audio.mp3) and the Aktura heading font (licensed under the ITF Free Font License, included in the repo).
- Existing voice: warm, playful and food-focused ("What are you craving?").

## Evidence on Hand
- Real assets: the landing video and soundtrack, and the Aktura and Manrope font files, under `src/features/landing/assets/`.
- Absent: real food photography, user research, testimonials, analytics. Do not fabricate any of these.

## Product Principles
- Cravings first: the experience starts from what the person wants right now, not from a menu or a plan.
- One table, one card: keep the arrangement systemised and preset, so every result looks good without effort.
- Swappable art: nothing in the logic or layout may depend on emoji.
- Craft is visible: motion, states and details are part of the product's purpose, and should be verified at real sizes.
- Frontend only: stay simple enough to run as a static site.

## Accessibility & Inclusion
No product-specific standard was set. Existing practice to preserve: reduced-motion handling, focus moved to each screen's heading, visible focus rings and readable contrast.
