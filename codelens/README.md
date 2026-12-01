# CodeLens

CodeLens will let visual learners edit Python and see variables and memory change through SVG diagrams. This milestone provides the backend infrastructure and the frontend API contract. There is no visual interface or deployed application yet.

**Expression evaluation for the current subset is implemented and tested; assignment is still intentionally unfinished.** Submitting `x = 1` currently returns an `IMPLEMENTATION_REQUIRED` diagnostic. An empty or comment-only program completes. The parser recognizes a small language; recognition does not mean evaluation is implemented.

## Run locally

Use Python 3.11 or newer. From the repository root:

```sh
cd codelens/backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e '.[test]'
python -m flask --app app:create_app run --host 127.0.0.1 --port 5001
```

From another terminal:

```sh
curl http://127.0.0.1:5001/api/health
curl -X POST http://127.0.0.1:5001/api/execute \
  -H 'Content-Type: application/json' \
  -d '{"source":"x = 1"}'
```

The second request should return HTTP 200 with a trace ending in `IMPLEMENTATION_REQUIRED`, not a successful evaluation. Try `{"source":""}` for a completed trace or `{"source":"import os"}` for a rejected program. See [the trace contract](docs/TRACE_SCHEMA.md).

## Test

From `codelens/backend`, with the virtual environment active:

```sh
python -m pytest -q
python -m pytest --run-student tests/test_student_engine.py -q
```

The first command tests the infrastructure and all completed expression checkpoints; it explicitly skips the remaining learner acceptance tests. The second enables those tests: they are expected to fail until your implementation is ready. Skipped tests do not count as completed expression/assignment support. To work incrementally, use `-k integer_expression` or another test name. Add your own tests as you implement each case.

The frontend currently contains only types, an API client, and reserved folders. From the repository root, with Node.js and npm installed, run:

```sh
cd codelens/frontend
npm ci
npm run typecheck
```

There is no frontend start/build command yet. React and the SVG interface come in a later milestone.

Expression checkpoint complete: 85 focused checks pass, including error locations and snapshots. The default suite has 160 passed and 27 pending assignment targets skipped. All completed expression tests run by default. See [the review](docs/REVIEW.md) and [your next name-assignment exercise](docs/ASSIGNMENT_CHECKPOINT.md). Run `python -m pytest --run-student tests/test_student_assignments.py -q` from backend to enable its 12 intentionally unfinished acceptance targets.

## Engine structure

```text
backend/app.py                  Flask factory, request cap, HTTP errors
backend/api/routes.py           Health and execution endpoints
backend/engine/parser.py        AST parsing and strict allowlist validation
backend/engine/interpreter.py   Statement sequencing, rollback, and snapshots
backend/engine/expressions.py   Completed learner expression evaluator
backend/engine/statements.py    YOUR assignment task
backend/engine/values.py        Tagged scalars, list heap, identity, and budgets
backend/engine/snapshots.py     Detached JSON-ready snapshots
backend/engine/errors.py       Diagnostic codes and source locations
backend/engine/limits.py       Centralized resource defaults
backend/tests/                 Infrastructure and learner acceptance tests
frontend/src/types/trace.ts     Frontend trace contract
frontend/src/api/client.ts      Future interface's HTTP boundary
examples/                      Programs for your acceptance tests
```

The engine has no Flask, React, or SVG dependency. Each request creates a fresh runtime. The environment maps names to tagged values; lists live in the heap and variables point to them by stable ID. Snapshots are recorded after successful statements, so backward playback will select existing state rather than rerun code.

## Current language boundary

The parser accepts single-target assignments, scalar literals (integer, boolean, string, None), name reads, integer `+`, `-`, `*`, `//`, `%`, unary signs, list literals, integer indexing, and index assignment. Expressions are executable now; name and index assignments remain learner implementation tasks. Boolean arithmetic is deliberately rejected by the planned evaluator. Normal Python precedence comes from the AST.

Calls, imports, attributes, slicing, chained/destructured/augmented assignments, floats, dictionaries, conditions, loops, functions, classes, and linked lists are rejected before execution. List append is deferred. Comments and empty input are accepted. This stage never runs submitted source with `exec` or `eval`.

Limits include 8 KiB source, 32 KiB request body, 2,000 AST nodes, depth 50, 10,000 evaluator ticks, a cooperative two-second deadline, 200 heap objects, 200 list items, 1,000-character strings, 500 snapshots, and a 2 MiB trace budget. Integers are currently limited to 53 bits so JSON numbers remain exact in JavaScript. The original spec's 256-bit goal would need a decimal-string wire encoding before expansion.

This milestone is for local development. A parent-enforced execution worker timeout, concurrency bounds, and hosting verification are still required before public deployment. Cooperative checks and AST validation are not a process sandbox. Loops are rejected entirely in this stage.

## Your contribution and next steps

Start with [the engine walkthrough](docs/ENGINE_WALKTHROUGH.md). It explains the AST, gives implementation checkpoints, and asks you to predict traces. The expression evaluator is now verified learner work. The assignment placeholder still contains hints without a solution. Write your code and add meaningful tests before we connect the visual interface.

The assistant provided infrastructure, tests, and documentation. Record your actual implementation and reasoning here as you complete the exercises. [PROMPTS.md](PROMPTS.md) tracks assistance; [REVIEW.md](docs/REVIEW.md) records the stage review. [SPEC.md](SPEC.md) contains the broader eight-hour plan.

GitHub Actions and deployment remain later milestones. No portfolio files or existing workflows are changed by this stage. Eventually a dedicated repository-root CodeLens workflow will run backend tests and frontend checks; a public app must pass those checks and the deployment smoke tests. GitHub Pages cannot host Flask; the spec describes the separate-backend and single-service options. No live app URL exists yet.
