# Table Tales

A playful virtual meal creator: upload food photos, remove their backgrounds, arrange them on a dining table, and export the result as a PNG. Frontend-only (React + TypeScript + Vite).

## Commands

- `npm run dev` start the dev server
- `npm run typecheck` check types
- `npm run lint` lint
- `npm run build` typecheck and build for production

## Structure

- `src/app` app shell
- `src/features/*` one folder per feature (landing, studio, tray, canvas, tables)
- `src/components` shared UI pieces (Button)
- `src/styles` design tokens and global CSS
- `src/lib` pure helpers
- `src/store` shared state (added in a later milestone)
