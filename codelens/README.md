# CodeLens

CodeLens helps visual learners understand Python by watching variables, arrays, and memory references change. The React editor and SVG visualization now use the real Flask/AST execution engine. Everything runs locally; a public deployment has not been created yet.

The learner implemented expression evaluation and both name/index assignments. The assistant provided infrastructure, tests, guidance, and the first frontend. See [CONTRIBUTIONS.md](docs/CONTRIBUTIONS.md) and [PROMPTS.md](PROMPTS.md) for the assistance record.

## Run locally

Use Python 3.11+ and a supported Node release (Node 24.15+ recommended; tested locally with Python 3.14.7 and Node 24.20.0). From the repository root, start the backend:

```sh
cd codelens/backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e '.[test]'
python -m flask --app app:create_app run --host 127.0.0.1 --port 5001
```

In a second terminal, from the repository root:

```sh
cd codelens/frontend
npm ci
npm run dev
```

Open http://127.0.0.1:5173/. Choose an example or edit Python, click Run code, then use Next/Previous, Play/Pause, Reset, speed, or the step slider. The initial frame is memory before execution. Select a variable or array cell to inspect its exact value and aliases. Editing invalidates the old trace; Run again to see the new program.

The Vite dev server proxies /api to Flask on port 5001. No permissive CORS configuration is needed locally. See frontend/.env.example for an optional separate API origin or different local backend port. Build-time VITE_ configuration is public, so never put secrets there.

## What works

- Editable Python with line numbers and the selected statement/error line highlighted.
- Variables drawn as boxes, arrays as indexed cells, and stable reference arrows for aliases, nested lists, and cycles.
- Real execution snapshots, forward/backward playback, read/write emphasis, short value transitions, and reduced-motion support.
- Editable examples for variables, shared arrays, nested lists, and an index bug.
- Helpful error messages, error inspection, preserved last-valid memory, and stale-request protection.
- Zoomable/scrollable SVG workspace; desktop editor-left/visualization-right layout and stacked narrow-screen layout.

Snapshots describe state after the highlighted operation. Selecting an earlier snapshot replays saved state; it does not execute Python backward or call the API again.

## Supported Python

Integers, booleans, strings, None, name reads/writes, integer + - * // %, unary signs, list literals, nested lists, positive/negative/computed indexes, and index assignments. Booleans are separate from arithmetic integers. Assigning b = a shares a list reference; updating a cell updates that one heap object.

Calls, imports, attributes, slicing, chained/destructured/augmented assignments, floats, dictionaries, conditions, loops, functions, classes, append/len/print, and linked lists are not supported yet. Unsupported syntax is rejected before execution. The original broader scope remains in [SPEC.md](SPEC.md).

## Test and build

From codelens/backend with the virtual environment active:

```sh
python -m pytest -q -ra
```

All completed learner checks now run by default: 204 backend tests pass with no skips. The legacy --run-student option is a no-op retained for old commands.

From codelens/frontend:

```sh
npm run typecheck
npm test
npm run build
```

The frontend has 21 tests for contract validation, API handling, playback, source edits/stale responses, SVG values/references/cycles, and diagnostics. Five fixtures generated through the actual Flask endpoint are shared by Python and React tests, so API drift fails the backend checks. Type checking and the production Vite build pass.

[The CodeLens Actions workflow](https://github.com/kadiekeslar/kadiekeslar.github.io/actions/workflows/codelens-tests.yml) runs backend checks on Python 3.11/3.14 and frontend tests/typecheck/build on Node 24. It is scoped to CodeLens paths; existing portfolio pages and workflows are preserved. See [REVIEW.md](docs/REVIEW.md) for recorded verification and [FRONTEND_READINESS.md](docs/FRONTEND_READINESS.md) for the integration review.

## Architecture

```text
React editor -> POST /api/execute -> Flask validation -> AST interpreter
                                                        |
React playback <- versioned JSON trace <- immutable memory snapshots
       |
SVG variables, list cells, and reference arrows
```

backend/engine/expressions.py and statements.py contain the learner's interpreter rules. values.py owns tagged scalars and the list heap; snapshots.py detaches history; parser.py rejects unsupported syntax. The engine has no Flask or SVG dependency. The HTTP boundary is backend/api/routes.py.

Frontend src/api/client.ts validates responses, playback/usePlayback.ts selects saved states, components/CodeEditor.tsx manages source/highlighting, and visualization/ contains layout/rendering. Types are in src/types/trace.ts. Source-code examples contain no animation instructions. Read [TRACE_SCHEMA.md](docs/TRACE_SCHEMA.md) for the wire contract.

## Limits and deployment

Limits include 8 KiB source, 32 KiB request body, 2,000 AST nodes, depth 50, 10,000 evaluator ticks, a cooperative two-second deadline, 200 heap objects, 200 list items, 1,000-character strings, 500 snapshots, and approximately 2 MiB of snapshot data. Integers are limited to 53 bits so JavaScript preserves their exact value. Submitted source is never run through exec or eval. Loops are currently rejected entirely.

This is a local integration build. Before exposing the API publicly, implement the isolated worker, external timeout, bounded concurrency, and hosting checks in the spec. GitHub Pages can serve a frontend build but cannot run Flask. A production backend host, static serving/API routing, explicit CORS if origins differ, and public smoke tests are still required. No live deployed URL exists yet.

Remaining original-release work includes linked lists and other deferred language features, learner-authored tests/reflection, production execution isolation, and deployment. The engine walkthrough and completed assignment guides remain available under docs/ as learning records.
