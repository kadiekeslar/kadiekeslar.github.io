# CodeLens React frontend

This React/TypeScript app uses SVG to render the version 1 traces from the Flask AST interpreter. It includes an editable Python textarea, line highlighting, examples, saved-state playback, variable/list/reference visuals, inspection/zoom, and error handling. It does not interpret Python in the browser.

Use Node 24.15+ (or another release accepted by package.json). Run npm ci, start Flask on port 5001, then run npm run dev here. Open http://127.0.0.1:5173/. Vite proxies /api to the backend. See .env.example for optional configuration; VITE_ values are public build-time data.

Run npm run typecheck, npm test, and npm run build. The tests use five real Flask traces shared with backend tests and cover API validation, playback, stale requests, SVG values/references/cycles, and errors. Generated production assets go into dist/ with relative asset paths; they are not deployed or served by Flask yet.

The app needs a running backend; it never substitutes fake execution frames when the server is unavailable. Public API isolation, hosting, linked lists, and future renderers remain later work. Read ../docs/FRONTEND_READINESS.md for the reviewed integration contract.
