# Table Tales

A playful craving builder: pick the foods and drinks you want right now from a library, arrange them on a dining table, add a note, and export a shareable card as a PNG. Frontend-only (React + TypeScript + Vite).

## Commands

- `npm run dev` start the dev server
- `npm run typecheck` check types
- `npm run lint` lint
- `npm test` run unit tests
- `npm run build` typecheck and build for production

## Structure

- `src/app` app shell and screen routing (address bar: `#/`, `#/choose`, `#/card`)
- `src/features/*` one folder per feature (landing, choose, card, library, plating)
- `src/components` shared UI pieces (Button)
- `src/styles` design tokens and global CSS
- `src/lib` pure helpers
- `src/store` shared state (Zustand)
