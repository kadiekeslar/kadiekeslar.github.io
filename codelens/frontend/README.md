# CodeLens frontend

The React/TypeScript frontend sends code to the Flask API and displays execution snapshots or labeled AI simulations as interactive SVG diagrams.

See the [project README](../README.md) for local setup and the demo examples.

## Main files

- `src/App.tsx`: editor state, API requests, loading and error feedback.
- `src/api/client.ts`: execution API client.
- `src/playback/usePlayback.ts`: movement through saved steps.
- `src/visualization/`: diagram layouts and SVG components.
- `src/learning/explainStep.ts`: plain-language explanations for interpreter traces.
- `tests/`: regression tests for API responses, playback, rendering and error handling.

Run `npm run typecheck`, `npm test` and `npm run build` from this folder.

GitHub Pages hosts the compiled frontend. Render hosts the Flask backend. `VITE_API_BASE_URL` is a public configuration value; the OpenAI key belongs only on the backend. AI diagrams are simulations, not independently verified execution.
