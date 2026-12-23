# Task: Rebuild the TaskFlow frontend in React

You are working in my TaskFlow repo (Express + MongoDB backend in `backend/`, vanilla JS frontend in `frontend/`). Rebuild the frontend in React with a much better, original design.

## Feature parity (required)
- Register, sign in, restore session via `GET /api/auth/me`, sign out. Token in localStorage (note the XSS trade-off in LEARNING.md).
- Summary from `GET /api/dashboard/summary`: total, pending, in_progress, completed, overdue, dueToday.
- Create, edit, delete tasks. Title max 120, description max 1000, status, priority, optional due date. The API rejects unknown fields.
- Search (300ms debounce), status and priority filters, sort by createdAt/dueDate/priority/title, order, pagination.
- Keep filters and page in the URL query string so refresh and Back work.
- Refresh summary and list after every change. If a page becomes empty after delete, go back one page.
- Date-only due dates are stored as end of day UTC. Display them by their UTC date so they don't shift a day in India. The backend's "due today" also uses UTC; document this limit, don't change it.

## Improvements
- Change status in one click from the list, with optimistic update and rollback on failure.
- Delete with a short Undo window (delay the DELETE request; commit it if the user leaves) in place of `window.confirm`.
- Keyboard shortcuts: `n` new task, `/` focus search, ignored while typing.

## Design direction: "station departure board"
Inspired by railway timetables and transit signs.
- Tasks are dense ruled rows in aligned columns, not cards. Due date is the leading column, with large tabular numerals.
- Summary is one horizontal strip of numbers split by rules; clicking one applies the matching filter where the API supports it.
- Type: Barlow Condensed for headings and numbers, Barlow for text.
- Colour: cool off-white background, near-black ink, one signal yellow for the active state; red only for overdue, green only for completed. Never use colour as the only signal.
- Square or 2px corners, 1px and 3px rules, no drop shadows.
- Motion: only a brief row update when status changes.
- On mobile, rows stack into two lines and stay scannable.

## Also
- The Task model has a MongoDB text index but search uses regex. Remove the unused index from the schema and tell me how to drop it from an existing database.

## How to work
1. Read the whole repo first (backend routes, services, tests, current frontend). Where this prompt and the code disagree, trust the code and tell me.
2. Post a short plan and file tree, then continue without waiting.
3. Create a branch `react-frontend`. Commit after each phase with a clear message.
4. Phases: (a) repo fixes, (b) Vite + React setup and API client, (c) auth, (d) main features, (e) design pass, (f) tests and docs.
5. Use any installed skills for frontend design, React best practices, web interface guidelines and browser testing.

## Stack
- React + Vite, JavaScript (not TypeScript), function components and hooks.
- Plain CSS Modules with design tokens in one `tokens.css`. No Tailwind, no component library, no Redux.
- Keep dependencies few and explain each one you add.
- Structure: `src/api/`, `src/features/<feature>/`, `src/components/`, `src/hooks/`, `src/styles/`.
- Keep the old frontend until the new one reaches feature parity, then delete it.

## Engineering rules
- One API client: base URL from `import.meta.env.VITE_API_BASE_URL`, adds the Bearer token, parses errors (including field errors), handles empty 204 responses and network failures, and logs out on 401 from a protected request (not on a failed login).
- Vite dev server on port 5500 with `strictPort: true`, so the backend's `CLIENT_ORIGIN=http://localhost:5500` keeps working.
- Cancel or ignore stale requests so fast typing in search never shows old results.
- Every view needs loading, empty, error (with retry) and success states. Disable buttons while submitting.
- Accessible: semantic HTML, labels, full keyboard use, visible focus, focus trapped in dialogs and returned on close, WCAG AA contrast, `prefers-reduced-motion`.
- Works from 360px to wide desktop.

## Repo fixes
- Add `backend/.env.example` with every variable `src/config/env.js` reads, using placeholder values only. Never commit `.env`.
- Add `frontend/.env.example`.
- Fix setup commands and paths in the README for Windows, macOS and Linux.
- Add `app.set('trust proxy', 1)` only when `NODE_ENV` is production, so rate limiting sees real client IPs behind one hosting proxy such as Render.

## Do not
- Change API routes or response shapes, except where listed here.
- Weaken validation, auth or ownership checks, or edit tests just to make them pass.
- Add fake data, fake statistics, testimonials or features that don't work.
- Use the usual AI-generated look: purple or indigo gradients, glassmorphism, glowing blobs, Inter as the display font, everything in rounded shadowed cards, emoji as icons, marketing slogans such as "Make today count".

## Done when
- `npm test` passes in `backend/`, and `npm run build` and `npm run lint` pass in `frontend/`.
- Frontend tests (Vitest + React Testing Library) cover the API client, auth flow and the main create/delete flow.
- You have run the app in a browser at 360px and 1440px and fixed what you found.
- The README is updated, with deployment steps (Render for backend, Netlify for frontend, MongoDB Atlas).
- `LEARNING.md` explains, in simple English, the folder structure, how one request travels from click to database, each hook used and why, and 15 likely interview questions with answers from this code.
- Your final report lists what you changed, what you verified and what you could not verify. Never claim a check passed unless you ran it.
