# TaskFlow Learning Guide

## Folder structure

- `backend/src/config/` loads and validates environment variables and MongoDB.
- `backend/src/routes/` maps HTTP paths to controllers.
- `backend/src/controllers/` handles request and response behavior.
- `backend/src/services/` owns database queries and business logic.
- `backend/src/models/` defines Mongoose schemas and indexes.
- `frontend/src/api/` contains API modules and the shared HTTP client.
- `frontend/src/features/` contains auth and task workflows.
- `frontend/src/components/` is available for shared presentational components.
- `frontend/src/hooks/` is available for reusable state or browser behavior.
- `frontend/src/styles/` contains design tokens and global CSS.

## How one request travels

1. A React event calls an API module.
2. The API module calls `apiRequest`, which adds JSON headers and the Bearer token.
3. Express CORS, JSON parsing, authentication, validation, and rate limiting process the request.
4. A controller calls a service.
5. The service queries MongoDB and serializes the task or dashboard result.
6. Express sends JSON or an empty `204`.
7. The React view updates state and refreshes the summary and task list.

## Hooks used

- `useState` holds local UI and form state. It is appropriate for values that do not need to be shared.
- `useEffect` restores a session, syncs URL state, listens for browser events, and loads data after auth/filter changes.
- `useRef` stores request sequencing, search focus, timers, and pending delete IDs without causing renders.
- `useCallback` stabilizes the workspace refresh function used by effects and interactions.

## Date behavior

Date-only due dates are converted by the backend to `23:59:59.999Z`. The frontend reads the UTC date prefix, such as `2026-01-20`, so India and other time zones do not shift it backward or forward. Dashboard due-today boundaries also use UTC; this is a current limit of the application.

## Authentication trade-off

The JWT is stored in `localStorage`, so JavaScript can read it. This is convenient for this learning app but vulnerable to theft through cross-site scripting. Production applications can reduce this risk with secure, HTTP-only cookies and appropriate CSRF controls.

## 15 interview questions

1. **What does Express do in TaskFlow?** It receives routes, applies middleware, validates requests, and returns JSON.
2. **Why use Zod on the backend?** Zod rejects malformed bodies and unknown fields before data reaches a service.
3. **How is ownership enforced?** Task queries include both the task ID and authenticated `userId`.
4. **Why keep database logic in services?** Services separate HTTP concerns from queries and make controllers easier to read.
5. **How does JWT authentication work?** Login creates a signed token; protected requests send it in `Authorization: Bearer`.
6. **Where is the password stored?** The backend stores a bcrypt hash, never the plain password.
7. **How does the API client handle `401`?** It clears the token and dispatches a logout event for protected requests, except login/register failures.
8. **How does TaskFlow handle `204`?** It treats the response body as `null` instead of trying to parse JSON.
9. **Why debounce search?** It waits 300 ms, avoiding an API request for every intermediate keystroke.
10. **How are stale search responses prevented?** A request sequence increments for each refresh, and only the latest response updates state.
11. **Why sync filters into the URL?** Refresh and browser Back/Forward restore the same view.
12. **How does optimistic status update work?** React changes the row immediately, rolls it back if PATCH fails, and refreshes summary data after success.
13. **Why delay deletion?** A short Undo window gives the user a chance to cancel; the API DELETE is sent after the window expires.
14. **How is the delete dialog avoided?** Task deletion uses undo instead of `window.confirm`, with a visible status and Undo action.
15. **Why use CSS Modules and tokens?** CSS Modules scope component styles, while `tokens.css` keeps shared colors and typography consistent.
