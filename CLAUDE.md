# Table Tales (Virtual Meal Creator)

Frontend-only app: pick the foods and drinks you are craving right now, arrange them on a table with a short note, and share it as an image card with the food details.

## Stack
React 19, TypeScript, Vite, Zustand (state), oxlint. No backend.

## Commands
- `npm run dev` – dev server (port 5173; also defined in `.claude/launch.json` as `dev`)
- `npm run lint` – oxlint
- `npm run typecheck` – TypeScript checking
- `npm test` – Vitest unit tests (plating rules)
- `npm run build` – TypeScript checking and Vite production build

## Structure
- `src/app` – app shell
- `src/features/*` – one folder per feature
- `src/components` – shared UI
- `src/styles` – design tokens and global CSS
- `src/lib` – pure helpers
- `src/store` – Zustand state

## Workflow

1. Understand the task and read the existing code before changing anything.
2. Follow the existing structure and styling tokens. Don't add dependencies without asking.
3. Explain significant technical decisions plainly, for a designer learning to code.
4. Prioritise visual quality, usability, responsive layout and interaction details (hover, focus, drag, empty and loading states).
5. After changes, run `npm run lint` and `npm run build`.
6. For UI changes, start the dev server and inspect the real rendered page in the browser tool (screenshot, console errors, narrow and wide widths).
7. Never say something works unless you verified it. Say what wasn't checked.
8. Finish with: files changed, checks run, results, remaining issues.
9. Make focused changes. Don't rewrite working components or refactor unrelated code unless necessary.
10. Maintain a consistent visual language, spacing system, typography and component behaviour. Don't make arbitrary visual changes.
