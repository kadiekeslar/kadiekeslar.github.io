# CodeLens

CodeLens turns code into a clear visual execution: editable code on the left, a large SVG canvas on the right, a short explanation and playback underneath. Python variables/lists, C arrays/pointers, and initial C++/SML integer subsets use separate backend engines and a common real execution trace. Everything runs locally; a public deployment has not been created yet.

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

Open http://127.0.0.1:5173/. Edit the code and click Run. Use Previous step, Next step, Play/Pause, Restart, or the timeline to explore real recorded states. Language detection runs automatically; a choice appears only when the syntax is ambiguous (for example, C versus C++). There are no modes, lesson selectors, example dropdowns, or visualization selectors. Select a name/cell for its full value; use zoom or Find this change for large diagrams. Editing cancels the old run and requires Run again.

The Vite dev server proxies /api to Flask on port 5001. No permissive CORS configuration is needed locally. See frontend/.env.example for an optional separate API origin or different local backend port. Build-time VITE_ configuration is public, so never put secrets there.

## What works

- Editable code with automatic language routing, line numbers and the selected statement/error line highlighted.
- Variables drawn as boxes, arrays as indexed cells, and stable reference arrows for aliases, nested lists, and cycles.
- Real execution snapshots, forward/backward playback, read/write emphasis, short value transitions, and reduced-motion support.
- A minimal editor/canvas layout with trace-derived explanations, stable whole-run positions, large values/cells, routed reference arrows, fading unrelated objects, and optional value inspection.
- Helpful error messages, error inspection, preserved last-valid memory, and stale-request protection.
- Zoomable/scrollable SVG workspace; desktop editor-left/visualization-right layout and stacked narrow-screen layout.

Snapshots describe state after the highlighted operation. Selecting an earlier snapshot replays saved state; it does not execute Python backward or call the API again.

## Supported Python

Integers, booleans, strings, None, name reads/writes, integer + - * // %, unary signs, list literals, nested lists, positive/negative/computed indexes, and index assignments. Booleans are separate from arithmetic integers. Assigning b = a shares a list reference; updating a cell updates that one heap object.

Calls, imports, attributes, slicing, chained/destructured/augmented assignments, floats, dictionaries, conditions, loops, functions, classes, append/len/print, and linked lists are not supported yet. Unsupported syntax is rejected before execution. The original broader scope remains in [SPEC.md](SPEC.md).

## C arrays and pointers: first memory increment

C now interprets local int variables, fixed-size one-dimensional arrays, array indexing, address-of (&), dereferencing (*), pointer copies/reassignment, multiple indirection, arrays of pointers, bounded pointer arithmetic, and pointer differences within one object. Arrays may have a literal size or infer it from an initializer; remaining initialized cells zero-fill. Uninitialized storage is visible and raises an error if read. This is simulated storage, not native process memory.

```c
int a[3] = {4, 8, 12};
int *p = a;
int *q = &a[1];
p = p + 1;
*p = 10;
int result = *q;
```

The arrows show p moving from a[0] to a[1], where q already points. Writing through p changes the same stored cell that q reads. Previous restores the old value and target from snapshots. No visualization selection is required. C/C++ share this source syntax, so choose C if the app asks which language you wrote.

Pointers to scalars use symbolic addresses such as &x; pointers to cells use &a[1]. NULL/0 pointers have no arrow. One-past pointers are explicitly marked: they may be formed and moved back, but cannot be read/written. Negative pointer-relative indexes are valid only when the final target remains inside the same storage object. Array names do not have Python list-copy/alias assignment semantics.

Use int declarations, integer + - *, parentheses and unary signs; snippets represent local declarations inside an implicit main scope. A single int main() wrapper and final return 0 work. There are no global-storage initialization/lifetime semantics, nested scopes, casts, pointer-to-whole-array types, multi-dimensional/variable-length arrays, multiple declarators in one declaration, or arbitrary integer-to-pointer conversion. Null conversion currently accepts literal 0 (including parentheses) or the built-in NULL spelling; general constant-expression null conversions are not implemented. Initializers are sequential in this model; expressions have no side effects.

C structs/fields, linked lists, loops/conditionals, and simulated malloc/free are the next requested increments. **They are not implemented in this checkpoint.** They require typed fields, scope/lifetime and control-flow events plus tests before being enabled.

C++ remains at its original initialized-int scalar subset; its pointers/references, structs/classes, vectors, new/delete, linked lists, trees and control flow are requested follow-up increments. SML is described below; its collection/function features are also still pending. These engines do not silently inherit C pointer semantics.

## Initial C++ and SML scalar support

C++ accepts initialized int declarations/reassignment, decimal integers, reads, parentheses, unary signs and + - *. Snippets or a single int main() wrapper with an optional final return 0 work. C comments are accepted. This is a small interpreter subset, not a compiler.

SML accepts integer val bindings (with shadowing), reads, + - *, parentheses, ~ negation, and nested comments. Reusing a name creates a new binding; it does not mutate the old binding.

```sml
val score = 2;
val bonus = 3;
val score = score + bonus;
```

New-language arithmetic stops on signed 32-bit overflow and preserves the last valid snapshot. Use decimal literals without leading zeros; positive literals above 2147483647 are rejected. Division, vectors, functions/recursion, classes, I/O and libraries remain unsupported. Arrays/pointers currently work in C only. Python keeps all its existing list functionality. See SPEC.md for exact boundaries and the expansion sequence.

SML integer precision varies by implementation; CodeLens explicitly chooses a checked 32-bit teaching model ([SML Basis INTEGER](https://smlfamily.github.io/Basis/integer.html)). It does not claim to simulate a particular compiler. C++ overflow is stopped as an educational error rather than simulating a value where the language does not define one ([C++ draft, expressions](https://eel.is/c++draft/expr.pre)).

API clients may send {source, language: "auto" | "python" | "c" | "cpp" | "sml"}. Omitting language preserves the old Python response. Ambiguity returns HTTP 409 with error.code AMBIGUOUS_LANGUAGE and candidate languages, without executing anything; resubmit with an explicit language. Successful explicit/auto runs include optional language metadata in the common trace envelope (C uses schemaVersion 2 for explicit pointer/uninitialized/array data; other engines retain version 1). Detection is conservative and syntax-based; unsupported features still produce honest errors.

## Test and build

From codelens/backend with the virtual environment active:

```sh
python -m pytest -q -ra
```

All 310 backend tests pass by default, with no skips, including the completed learner checks and added language checks. See docs/REVIEW.md for measured verification. The legacy --run-student option is a no-op retained for old commands.

From codelens/frontend:

```sh
npm run typecheck
npm test
npm run build
```

All 75 frontend tests, type checking, and the production build pass. Coverage includes real multilingual contract fixtures, API handling/detection ambiguity, playback, edits/stale responses, explanations, stable SVG values/references/cycles, nested/shared arrays, route collisions, and diagnostics. The fixtures are generated through Flask and checked against the actual API by backend tests. Regenerate intentionally from backend with `PYTHONPATH=. python scripts/update_frontend_fixtures.py`.

[The CodeLens Actions workflow](https://github.com/kadiekeslar/kadiekeslar.github.io/actions/workflows/codelens-tests.yml) runs backend checks on Python 3.11/3.14 and frontend tests/typecheck/build on Node 24. It is scoped to CodeLens paths; existing portfolio pages and workflows are preserved. See [REVIEW.md](docs/REVIEW.md) for recorded verification and [FRONTEND_READINESS.md](docs/FRONTEND_READINESS.md) for the integration review.

## Architecture

```text
React editor -> POST /api/execute -> language routing -> selected bounded engine
                                                        |
React playback <- versioned JSON trace <- immutable memory snapshots
       |
SVG variables, list cells, and reference arrows
```

backend/engine/expressions.py and statements.py contain the learner's interpreter rules. values.py owns tagged scalars and the list heap; snapshots.py detaches history; parser.py rejects unsupported syntax. The engine has no Flask or SVG dependency. The HTTP boundary is backend/api/routes.py. engine/languages contains separate Python, C, C++, and SML entry points. C has its own typed lvalue/parser/runtime layers in c_parser.py and c_memory.py; C++ and SML share the earlier scalar executor and all three reuse bounded tokenization/IR helpers; they do not transpile or compile submitted source.

Frontend src/api/client.ts validates responses, playback/usePlayback.ts selects saved states, components/CodeEditor.tsx manages source/highlighting, and visualization/ contains layout/rendering. Types are in src/types/trace.ts. Layout is planned once from the entire trace, renderers are selected by proven heap kind, and narratives use actual events/values. No source contains animation instructions. Read [TRACE_SCHEMA.md](docs/TRACE_SCHEMA.md) for the wire contract.

## Limits and deployment

Limits include 8 KiB source, 32 KiB request body, 2,000 AST nodes, depth 50, 10,000 evaluator ticks, a cooperative two-second deadline, 200 heap objects, 200 list items, 1,000-character strings, 500 snapshots, and approximately 2 MiB of snapshot data. Python integers are limited to 53 bits so JavaScript preserves their exact value. The additional scalar engines deliberately use checked signed 32-bit integers. Submitted source is never run through exec or eval. Loops are currently rejected entirely.

This is a local integration build. Before exposing the API publicly, implement the isolated worker, external timeout, bounded concurrency, and hosting checks in the spec. GitHub Pages can serve a frontend build but cannot run Flask. A production backend host, static serving/API routing, explicit CORS if origins differ, and public smoke tests are still required. No live deployed URL exists yet.

Remaining work includes richer language subsets, linked lists, stacks/trees/graphs and eventually parallel traces, learner-authored tests/reflection, production execution isolation, and deployment. The engine walkthrough and completed assignment guides remain available under docs/ as learning records.

## Automatic structural visualization (new)

Reference-bearing Python lists automatically use a tree-shaped, linked-reference, or general object graph layout, depending on their current topology. Aliases appear as node labels. Ordinary scalar arrays and exact C pointer targets retain the existing memory view. Tree and chain labels describe the observed shape, not a guaranteed semantic data type. Current graph layouts can still have crossing edges; layouts update as topology changes. The five new focused tests are not included in the earlier reported test counts; this increment has not been independently run in a browser or locally tested.
