# CodeLens React frontend

A minimal React/TypeScript workspace: editable source on the left, large SVG visualization on the right, one short trace-derived explanation, Run, Play/Pause, Previous/Next step, Restart and a timeline. No learning modes or example/structure selectors. Language routing is automatic; ambiguous source prompts for clarification. Small zoom/focus aids and selected-value inspection are available on demand.

Use Node 24.15+ (or another version accepted by package.json). Run npm ci, start Flask on port 5001, then npm run dev here. Open http://127.0.0.1:5173/. Vite proxies /api; .env.example documents optional configuration. VITE_ values are public build-time data.

Run npm run typecheck, npm test, and npm run build. Real Flask fixtures for Python/C/C++/SML are consumed by React and verified by backend tests. Coverage includes UI, detection ambiguity, stale requests, playback/timeline, explanations, stable nested/shared/cyclic memory, and arrow routing. The app never substitutes fake frames when the backend fails.

visualization/layout.ts creates a stable scene plan from the whole run; renderers/ dispatches by actual heap kind. No tree/list classification is guessed from names. The frontend interprets no language itself. New languages reuse the same trace renderer. Public isolation/hosting and richer language/structure semantics remain future work; see ../SPEC.md and ../docs/REVIEW.md.
