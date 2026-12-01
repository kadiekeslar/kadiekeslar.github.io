# CodeLens project specification

CodeLens helps visual learners understand code by connecting each execution step to a visible change in memory. The first release will let learners edit a supported subset of Python, run it, and inspect variables, arrays, and linked lists using React and SVG. A Python AST interpreter behind Flask will produce execution snapshots; the frontend will render those snapshots without interpreting Python itself.

Status: the variables/arrays backend and the first local React/SVG interface are working. The learner implemented expression evaluation, diagnostics fixes, name assignment, and index assignment. All completed tests run by default. This status does not mean the broader original release is complete.

## Current implementation milestone

Verified all 38 remaining assignment checks and all 199 existing backend checks after learner commit 500a517. Adding five shared frontend/API contract fixtures brings the backend suite to 204 checks with no skips. The frontend has 21 tests, strict type checking, and a production build. Local browser checks exercised edited code, aliased mutation, backward restoration, errors, and responsive controls.

React now has the left-side editor, SVG memory view, line highlighting, examples, playback controls, speed/scrubbing, selection/zoom, read/write emphasis, reference arrows, and diagnostic inspection. Vite proxies /api to Flask locally. Version 1 snapshots, typed values/references, source positions, and changes connect the layers; shared real-API fixtures and runtime response validation check that boundary.

The parser supports variables, arithmetic, name/index assignments, and simple/nested lists. Calls, conditions, loops, append/len/print, Node/linked lists, and their additional visualizations remain future work. The renderer currently understands list heap objects; extend its object types/validation and add a separate Node renderer when that concept is implemented.

The CodeLens-only GitHub Actions workflow is added at repository root; existing portfolio pages/workflows are unchanged. Integers remain capped at 53 bits; expanding to 256 bits needs decimal-string encoding. Public worker isolation, concurrency/timeouts, deployment, and the learner's own tests/reflection are still outstanding. See docs/FRONTEND_READINESS.md for the current spec-to-implementation review. The original eight-hour plan below remains the target scope, with deferred features explicitly identified here.

## First release scope

| Area | Required behavior |
| --- | --- |
| Editor | Editable Python source with line numbers; load and modify bundled examples. A plain textarea with a synchronized line gutter is sufficient initially. |
| Execution | Run supported Python through an AST interpreter; return deterministic snapshots, source locations, changes, and errors. |
| Variables | Named boxes for integers, booleans, strings, and None; reference arrows for heap objects. |
| Arrays | Python lists drawn as indexed cells; show creation, reads, replacement, append, and aliases. |
| Linked lists | Built-in educational Node objects drawn as value boxes with next arrows; support creation, traversal, and pointer reassignment. |
| Playback | Previous, next, play, pause, reset to initial state, and speed selection. Stepping backward restores a saved snapshot. |
| Source tracking | Highlight the line associated with the selected execution event; distinguish completed operations, condition checks, and failures. |
| Animation | Animate changed values and reference arrows between adjacent snapshots; larger jumps may render immediately. |
| Bugs | Preserve the last valid state, identify the failing line, and explain the failed operation. Correctly executed logical bugs remain visible for the learner to inspect. |
| Delivery | README, automated tests, GitHub Actions, prompt history, implementation review, and a working deployed app. |

Exclude accounts, persistence, arbitrary packages, general Python compatibility, a full debugger, user-defined functions/classes, recursion, advanced algorithms, collaboration, and automatic diagnosis of logical mistakes. Future concepts should extend the runtime value model and renderer registry without replacing the execution protocol.

## Eight hour work plan

Times are targets rather than guarantees. Keep the core interpreter and its tests ahead of visual polish.

| Time | Work and completion gate |
| --- | --- |
| 0:00–0:30 | Confirm this spec, scaffold React/Flask, freeze the snapshot schema, and add minimal CI. |
| 0:30–2:15 | Build runtime values, AST validation, budget accounting, and snapshot collection. The learner implements assignment and expression handling with tests. |
| 2:15–3:15 | Add conditions, loops, list mutation, Node operations, diagnostics, and the Flask endpoint; verify real example traces. |
| 3:15–5:00 | Connect editor and API; implement SVG variables, arrays, nodes, arrows, line highlighting, and backward/forward playback. |
| 5:00–5:45 | Add play/pause, basic transitions, error presentation, examples, and integration tests. |
| 5:45–6:30 | Complete README and implementation review; fix correctness issues and run all checks. |
| 6:30–8:00 | Deploy, smoke test the public app, resolve hosting issues, and record final URLs and limitations. |

If time slips, simplify animation, editor conveniences, and visual styling first. Keep variables, arrays, linked lists, trace replay, limits, diagnostics, tests, and deployment. If those cannot fit, explicitly revise scope together rather than silently marking the project complete.

## Architecture

```text
React editor → POST /api/execute → Flask request validation
                                      ↓
                              AST subset validation
                                      ↓
                          interpreter and bounded runtime
                                      ↓
                         immutable trace and diagnostics
                                      ↓
React playback state ← versioned JSON snapshots
        ↓
SVG renderer registry + transitions between snapshots
```

The engine is a Python package with no Flask, React, SVG, layout, or color dependencies. Flask translates HTTP into engine inputs and results. The frontend consumes only the documented trace schema. Object positions, arrow geometry, and animation timing belong to the frontend.

Use a runtime environment mapping variable names to tagged values and a heap mapping stable object IDs to lists or nodes. This preserves identity and aliasing: assigning `b = a` copies a reference, while mutating `a[0]` changes the single referenced list. Snapshot serialization creates detached data; later mutations cannot alter earlier snapshots.

Start with full snapshots because they make backward stepping straightforward. Include change events for visual emphasis, but do not require a particular renderer to understand them. A concept renderer receives the current snapshot, previous snapshot, selection, and read/write metadata. New heap kinds can add renderers through a registry. Systems and parallel computing may eventually require new event types and a schema revision; they are not promised by the initial sequential runtime.

## Supported Python subset

Use `ast.parse` and explicit dispatch over allowed AST node types. Validate the entire AST before executing any statement, including unreachable branches. Never invoke `exec`, `eval`, `compile`, imports, or arbitrary host functions on user code.

| Construct | First release contract |
| --- | --- |
| Literals | Bounded integers, booleans, strings, None, and list literals. No floats or dictionaries. |
| Names | Read defined variables; assign one simple target per statement. No destructuring or chained assignment. |
| Arithmetic | Integer `+`, `-`, `*`, `//`, `%`, unary `+` and `-`. No exponentiation, string repetition, or implicit coercion. |
| Conditions | `==`, `!=`, `<`, `<=`, `>`, `>=`; `is` and `is not` for None and references; boolean `and`, `or`, and `not` with short circuiting. Document supported operand types. |
| Statements | Assignment, expression statements for permitted calls, `if/else`, `while`, and `for name in range(...)`. No break/continue in this release. |
| Range | One to three integer arguments; reject a zero step; iterate lazily with a bounded iteration count. |
| Lists | Integer indexing including valid negative indexes, index assignment, `len(list)`, and `list.append(value)`. No slicing, removal, or direct list iteration initially. |
| Linked lists | Built-in `Node(value, next=None)`, `.value` and `.next` reads and writes. `next` must reference another node or None. No user-defined class declaration is required. |
| Output | `print` with bounded scalar arguments; capture text in snapshots. Reject arbitrary object formatting. |

Reserve built-in names `Node`, `range`, `len`, and `print`. Attribute access is allowed only on interpreter-owned nodes and only for `value` and `next`. Method calls are allowed only for interpreter-owned lists and only for `append`. AST calls must match explicit forms; never use general `getattr`, host reflection, or Python method dispatch on submitted names.

Use Python-style integer floor division, negative indexes, and truthiness for supported values. Treat booleans as distinct from integers for arithmetic and indexing, and explain this intentional subset restriction. List and node comparisons support identity checks; structural list equality is deferred to avoid cyclic traversal. Scalar ordering requires matching supported types. Unsupported constructs produce a specific diagnostic, not a guessed result.

## Execution limits

Initial configurable defaults:

| Resource | Limit |
| --- | --- |
| Request body and source | 32 KiB JSON body; 8 KiB UTF-8 source |
| Parsed AST | 2,000 nodes; nesting depth 50 |
| Runtime work | 10,000 expression/statement evaluation ticks and 1,000 total loop iterations |
| Trace | 500 snapshots including initial and terminal events; 2 MiB serialized trace |
| Heap | 200 allocated objects; 200 entries per list |
| Values | 53-bit integers initially; 1,000 characters per string |
| Output | 4 KiB total captured text |
| Runtime | Two-second execution deadline checked during evaluation |

Charge a work tick on every evaluator entry and loop-condition check, even when a statement produces no snapshot. Check bounds before allocating, appending, serializing, or committing oversized values. An infinite loop such as `while True: x = 1` must stop predictably. Reserve room for a terminal diagnostic when a trace cap is reached.

Before public deployment, execute parsing and interpretation in a short-lived child process with a parent-enforced wall timeout, bounded result size, cleanup on timeout, and bounded concurrent workers. AST limits after parsing alone cannot protect the parser, and cooperative engine checks alone cannot stop a stuck operation. Keep the worker isolated from application secrets and provide no filesystem/network capabilities through the language. Verify request and worker limits on the deployed host. This is a bounded educational interpreter, not a general Python sandbox.

## Trace contract

`POST /api/execute` accepts `{ "source": "x = 1\nx = x + 2" }`. The response contains `schemaVersion: 1`, a status (`completed`, `error`, or `limit`), ordered snapshots, and an optional diagnostic. Stable error codes let the frontend avoid parsing prose.

Each snapshot contains:

- `step`: zero-based sequence number.
- `event`: `initial`, `statement`, `condition`, `loop_bind`, `error`, or `complete`.
- `line` and `column`: one-based source location, or null for initial/complete.
- `environment`: variable names mapped to tagged scalar or reference values.
- `heap`: object IDs mapped to typed object records.
- `changes`: writes, reads, allocations, output additions, and evaluated condition results, with variable/object/index/field targets.
- `stdout`: captured output up to this step.
- `diagnostic`: null except on a terminal error/limit event.

Example runtime values are `{ "kind": "int", "value": 3 }`, `{ "kind": "none" }`, and `{ "kind": "ref", "id": "o1" }`. A list object is `{ "kind": "list", "items": [...] }`; a node is `{ "kind": "node", "value": {...}, "next": {...} }`. Use the same tagged reference representation in variables, list entries, and node fields. Retain allocated objects for the duration of a run; distinguish nodes that become unreachable instead of simulating garbage collection.

Snapshots describe state **after** the named operation. A condition event records the condition's result before its body runs. A for-loop emits a binding event before each body iteration. Compound control statements do not produce a second ambiguous mutation snapshot. An error event points to the attempted operation and preserves the last committed state. The UI labels these distinctions clearly rather than implying the highlighted line is about to run.

For `x = 1; x = x + 2` on separate source lines, the meaningful sequence is initial empty state, line 1 with x=1, line 2 with x=3, and complete. Backward stepping from line 2 shows x=1 without re-executing anything.

Diagnostics contain `code`, `message`, `line`, `column`, and `hint`. Include `SYNTAX_ERROR`, `UNSUPPORTED_SYNTAX`, `UNDEFINED_NAME`, `TYPE_ERROR`, `INDEX_OUT_OF_RANGE`, `NULL_POINTER`, `DIVISION_BY_ZERO`, and `EXECUTION_LIMIT`. For an invalid array index, include attempted index and current length; for `current.next` when current is None, identify the null reference. Do not expose internal server tracebacks.

Valid requests with program failures return HTTP 200 and a structured trace; malformed JSON/source fields return 400, oversized requests 413, and exhausted worker capacity 429. Unexpected infrastructure failures return 500 with a generic message. Provide `GET /api/health` for deployment checks.

## Learner interface

Use a two-column desktop layout: code editor on the left and a larger SVG workspace on the right, with execution controls below the workspace. Stack the panels on narrow screens. Provide an example selector, Run action, step count, a small legend, and an error panel.

Run executes the entire bounded program once. Playback only changes the selected snapshot. Disable movement beyond the first/last snapshot and stop playback on errors. Editing invalidates the current trace, pauses playback, and asks the learner to Run again through an inline message. A request ID prevents a late response from replacing results for newer source.

Use stable object IDs as React keys and for deterministic layout. Draw arrows from variable references and node fields to their targets. Show None explicitly. Arrays show indexes and accessed cells. Display cyclic links with routed arrows without recursively traversing the graph. Selecting a box shows its exact value and aliases. Apply a short transition for adjacent steps, cancel pending animation on rapid navigation, and respect reduced-motion preferences. Pair colors with labels/outlines so meaning does not depend on color.

## Example programs

Bundle editable examples as source files and test each through the real engine:

1. Variables: assign `x = 2`, `y = x + 3`, then `x = y`; show each value change.
2. Arrays: create `[3, 1, 4]`, alias it with `other = values`, replace `values[1]`, and append a scalar; both names point to one object.
3. Linked lists: construct three nodes with `Node`, traverse with `current = current.next`, then bypass a node by changing `.next`; show old and new arrows.
4. Bounds bug: access index 3 in a three-element array; keep the array visible and mark the invalid index.
5. Pointer bug: follow `.next` from None; show the last valid pointer and failing source line.
6. Loop bug: run an infinite loop; stop at the configured budget with a helpful limit message.

## Proposed repository structure

The repository is `https://github.com/kadiekeslar/kadiekeslar.github.io`. Keep CodeLens source and documentation under `codelens/` so the existing portfolio and other projects remain intact. Local deliverable copies live in `outputs/`; the repository copies are `codelens/SPEC.md` and `codelens/PROMPTS.md`. The tree below is relative to `codelens/`, except GitHub Actions workflows, which belong at repository root and should use CodeLens path filters and working directories.

```text
codelens/
  README.md
  .gitignore
  # Repository root: .github/workflows/codelens-tests.yml
  backend/
    pyproject.toml
    app.py
    api/routes.py
    execution/worker.py
    engine/
      interpreter.py
      expressions.py
      statements.py
      values.py
      validator.py
      snapshots.py
      limits.py
      errors.py
    tests/
      test_expressions.py
      test_statements.py
      test_heap.py
      test_traces.py
      test_limits.py
      test_api.py
      test_worker.py
  frontend/
    package.json
    src/
      App.tsx
      api/client.ts
      types/trace.ts
      components/CodeEditor.tsx
      components/ExecutionControls.tsx
      components/ErrorPanel.tsx
      playback/usePlayback.ts
      visualization/Visualization.tsx
      visualization/layout.ts
      visualization/renderers/Variables.tsx
      visualization/renderers/Array.tsx
      visualization/renderers/LinkedList.tsx
    tests/
  examples/
    variables.py
    arrays.py
    linked_lists.py
    index_error.py
    null_pointer.py
    infinite_loop.py
  tests/e2e/
  docs/
    TRACE_SCHEMA.md
    ENGINE_WALKTHROUGH.md
    REVIEW.md
  SPEC.md
  PROMPTS.md
```

Use TypeScript for frontend schema safety, React with a minimal build setup, pytest for Python, and a lightweight React test runner plus a small browser smoke suite. Freeze actual dependency versions and commands when scaffolding. Avoid a plugin framework or extra services for this release.

## Learner ownership of the engine

Reserve `engine/expressions.py` and simple name assignment in `engine/statements.py` for the learner. The assistant can scaffold interfaces, runtime helpers, and failing tests, but should not fill these implementations before the learner has had a chance to work on them.

The learner will implement literal/name evaluation, integer arithmetic and operand checks, and assignment that evaluates the right-hand side then stores a tagged value. This is meaningful interpreter work used by every concept. They will also write or meaningfully modify tests for reassignment, undefined names, type errors, and list-reference aliasing, and explain why copying a reference differs from copying an object.

Learning sequence: inspect `ast.dump` for a short example; predict the environment after each line; implement evaluation dispatch; implement assignment; run focused tests; compare the resulting trace with the prediction. Document the path from AST node through environment mutation to immutable snapshot in `ENGINE_WALKTHROUGH.md` in the learner's own words. Record actual contributions and assistance honestly in the README and prompt log. Until this work is done, the engine milestone remains incomplete.

## Testing plan

Write tests alongside each feature before moving to the next milestone. Assertions should verify language behavior, runtime identity, and observable trace/UI outcomes.

| Layer | Required checks |
| --- | --- |
| Expressions and statements | Arithmetic, precedence, negative floor division, variable reassignment, undefined names, short circuiting, branch selection, range binding, and loop termination. |
| Heap | Aliases share IDs; mutation affects both aliases; negative indexes work; invalid indexes preserve state; append limits hold; node rewiring, None access, and cycles serialize correctly. |
| Trace | Correct post-operation state and source line; deterministic IDs; old snapshots stay unchanged; initial and terminal events; errors preserve committed state; schema fixture matches TypeScript types. |
| Input and limits | Reject imports, functions, classes, comprehensions, dunder access, and unauthorized calls, including in dead branches; terminate empty/infinite loops; bound integer growth, nesting, heap, output, source, and trace size. |
| API and workers | Validate request/status contract; kill a timed-out worker; clean up children; reject excess concurrency; sanitize internal errors. |
| Frontend | Render variables/list/node fixtures; show aliases and cycles; step bounds; backward replay; reset; play/pause with fake timers; editing invalidation; stale response rejection; line/error highlighting. |
| End to end | Edit an example and see different SVG values; step forward/back and inspect source/value changes; rewire a node and see its arrow change; show an index error and recover by editing/rerunning. |
| Public deployment | Health check; real execution request; all three concept examples; error and limit examples; refresh page; verify same-origin API routing and playback. |

Do not rely on snapshot text dumps or screenshots alone. Assert relevant values, IDs, connections, source locations, and messages. Use a small set of schema fixtures as the engine/frontend boundary. Avoid a broad test matrix that consumes the delivery window.

## Git and prompt workflow

The initial local planning milestone is committed. Add the planning documents to the existing repository under `codelens/`, preserving its history and unrelated files. Before each later milestone, inspect the current diff and run its relevant tests. Make small commits for scaffold/CI, runtime, learner engine contribution, API, visualizations, playback/errors, and deployment/docs. Do not claim checks passed if they were not run; keep incomplete work clearly labeled.

Append substantive project prompts to `PROMPTS.md` with date, original wording, outcome, affected files, verification, and commit reference when available. Preserve meaningful follow-up instructions and design decisions, not tool output or credentials. The Git log provides commit provenance; a prompt entry may refer to the commit that contains it rather than embedding its own hash.

Create `docs/REVIEW.md` when reviewing the implementation, not before code exists. Record reviewed commit, scope, commands/results, findings with severity and file locations, fixes/retests, remaining limitations, and deployment smoke results. Each review must examine engine/UI separation, identity and snapshot correctness, limit enforcement, learner contributions, and documentation accuracy.

## CI and deployment plan

GitHub Actions should run on pushes and pull requests. Use separate backend and frontend jobs: install pinned dependencies, run pytest, run frontend tests, check TypeScript, and build production assets. Include a small end-to-end job once the app can run locally. Make deployment contingent on passing required checks where the hosting/repository configuration supports it.

Proposed deployment: one Render web service serves Flask's API and the built React assets from the same origin. A production WSGI server starts Flask; API routes must not be swallowed by the SPA fallback. Build the frontend during deployment and copy its output to the configured static directory. Bind the service to the platform-provided port and verify multiprocessing support and resource caps on the selected host. Confirm current platform requirements during implementation; no hosting resources or costs are authorized by this spec alone.

The repository location does not require GitHub Pages hosting. GitHub Pages cannot run the Flask backend ([GitHub documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)). The single-service deployment above remains the simplest initial option, with its service root set to `codelens/`. If the frontend is later published at `https://kadiekeslar.github.io/codelens/`, build assets with base path `/codelens/`, host Flask separately, configure the API base URL and an explicit CORS origin, and preserve the portfolio publication workflow. The public CodeLens URL is not created by adding these planning files.

The README must include purpose, supported syntax and restrictions, prerequisites, local setup and exact commands, examples, architecture, testing, execution limits, deployment steps, live URL, known limitations, prompt log, learner contribution, and review links. Finish by testing the actual public URL rather than relying only on a successful build or deploy status.

## Completion criteria

- A learner can edit and run each of the three concept examples, and the visuals derive from the returned trace.
- Previous/next/play/pause/reset work, and source highlighting agrees with the selected event.
- List aliases and node pointer changes are visibly correct; cycles cannot hang rendering.
- Errors show the failing operation alongside the last valid state; loop and resource limits stop execution.
- Engine code contains no SVG/layout logic, and frontend code contains no Python interpreter.
- The learner has implemented and explained the agreed engine components and tests.
- Relevant local tests and GitHub Actions pass; commits and prompts document the work.
- README and implementation review describe actual behavior and known limitations.
- The deployed app passes the public smoke checks, and its URL is recorded.
