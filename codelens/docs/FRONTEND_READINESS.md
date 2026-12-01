# CodeLens backend and frontend integration review

Reviewed learner index-assignment commit `500a517` against SPEC.md. The variables-and-arrays backend is ready for local React integration, and the first React/SVG interface is now connected. The full first-release spec is not complete: linked lists, control flow, calls/append, and public deployment remain future work.

## Execution contract

| Requirement | Verified integration |
| --- | --- |
| Real execution | React sends edited source to POST /api/execute; Flask runs the learner's AST evaluator and assignment handler. No frontend interpreter or canned execution animations. |
| Memory | Tagged scalars and stable list references; names and array cells reference the same heap IDs when aliased. Negative indexes normalize in change events. |
| Replay | Version 1 snapshots contain environment, heap, line/column, changes, and diagnostics. Frontend steps through those saved states without another API request. |
| Highlighting | Events represent completed statements; errors identify the attempted operation and preserve the last committed state. Source columns are one-based characters. |
| Errors | HTTP 200 program-error traces remain inspectable; request/server failures use the HTTP error envelope. The client rejects incompatible or malformed traces and explains connection failures. |
| Precision | Integers remain within the exact JavaScript integer range. Expanding beyond 53 bits needs a string-based wire encoding first. |
| Compatibility | Five fixtures from the actual Flask endpoint are used by backend and frontend tests: variables, aliasing/mutation, bounds failure, syntax failure, and a cyclic list. Python tests prevent fixture drift; the TypeScript client validates these shapes at runtime. |

The health endpoint reports schemaVersion 1, concepts variables/arrays, stage variables-arrays, and learnerImplementationRequired false for this supported subset. It is not a public-sandbox certification.

## Frontend behavior

The editor is on the left and SVG memory view on the right on desktop, with playback underneath. Small screens stack the panels; the canvas scrolls and zooms. An editable example selector includes variables, aliases, index errors, and nested lists. Run starts at the initial snapshot. Next/previous, play/pause, reset, speed, and a step scrubber select saved snapshots.

Variables and indexed array cells display values; reference arrows use stable object IDs. Read/write styling and a short value transition reflect trace changes. Selecting a box reveals its exact value and variable aliases. Nested and cyclic references use ID lookup rather than recursive graph rendering. Reduced-motion preferences disable transitions. Errors have an inspection action, source highlight, and the preserved memory view.

Editing cancels/invalidate the previous run, pauses playback, and requires Run again. A request sequence and AbortController prevent stale responses from replacing newer code. Rendering and playback are separate from the Python engine. The initial renderer supports list objects only; add a Node renderer and extend the heap/type validator when linked lists are implemented, keeping layout in the frontend.

## Local connection

Start Flask on 127.0.0.1:5001 and Vite on 127.0.0.1:5173. The Vite /api proxy reaches Flask without permissive CORS. Development proxy origin can be changed through CODELENS_BACKEND_URL. An optional build-time VITE_API_BASE_URL supports a later separate API host; it is public configuration, never a secret. A separate host will also need an explicit allowed frontend origin on the backend.

The Vite build uses relative assets by default, suitable for a later /codelens/ static directory. Flask does not serve this production bundle yet, and GitHub Pages cannot execute Flask. Local preview is not a deployed app.

## Validation and limits

- Remaining assignment checks: 38 passed with the former opt-in flag before promotion; the entire existing backend suite passed 199 tests.
- All completed checks are now enabled by default; the automatic student-skip hook is removed. The legacy --run-student option is retained as a no-op for old commands.
- Adding the five shared API fixtures brings backend checks to 204, with no skips. React/client/playback tests pass alongside type checking and a production build; see REVIEW.md for the final counts.
- Live browser verification used actual edited source: a=[10,20], b=a, then a[-1]=42. Both reference arrows target one object; backward playback restores 20. The index-error example highlights the failed line and preserves the original list. Desktop and narrow-screen controls were inspected.
- The new CodeLens-only GitHub Actions workflow runs Python 3.11/3.14 and Node 24 checks, including fixture consistency. Existing portfolio pages/workflows are preserved; the dedicated workflow is the only file added outside codelens/.

Before public deployment, add the spec's isolated execution worker, parent-enforced timeout, concurrency limits, and deployment checks. Calls, loops, conditions, Node/linked-list objects, append/len/print, and their visualizations are not supported yet. The learner still needs to author meaningful tests and their own reflection, recording any assistance accurately. These gaps do not block local variables/arrays visualization, but they remain required work for the broader original release.

When the trace contract intentionally changes, run `python scripts/update_frontend_fixtures.py` from the installed backend environment, review the resulting fixture diff, and rerun both test suites. Do not regenerate fixtures merely to hide unexpected behavior changes.
