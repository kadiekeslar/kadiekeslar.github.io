# CodeLens backend scaffold review

Date: December 1, 2026. Reviewed the stage working tree based on commit `fd099a7ce40e7b19927e7f8e370376df53da3d59`. This review is included in the commit titled `feat: scaffold CodeLens backend and learner engine tasks`; use Git history for that resulting commit's hash.

## Scope and results

Reviewed Flask request validation, AST allowlisting, runtime heap/identity, snapshot isolation, statement rollback, limits, learner task boundaries, tests, frontend API types, and documentation. Changes are confined to `codelens/`. No interface, deployment, or portfolio changes are included.

| Check | Result |
| --- | --- |
| `python -m pytest -q` in backend | 75 passed, 15 learner acceptance tests skipped explicitly |
| `python -m pytest --run-student tests/test_student_engine.py -q --tb=no` | 15 expected failures at the unfinished learner functions; real evaluation/assignment is not complete |
| `python -m pip check` | No broken requirements |
| `npm run typecheck` in frontend | Passed |
| Flask on localhost port 5001 | Health, empty execution, implementation-required, syntax error, and unsupported import returned expected HTTP 200 JSON responses |
| Source and diff inspection | No user-code exec/eval, no engine rendering/Flask dependency, and no change outside CodeLens |
| Whitespace check | `git diff --check` and added-file check passed before publication |

Test environment: Python 3.14.7 and Node.js 24.20.0. Python 3.11 is the declared minimum but was not separately exercised here. This stage was not deployed or verified in GitHub Actions.

## Findings and fixes

- Medium, fixed: the spec originally allowed 256-bit integers while the frontend represents JSON numbers as JavaScript numbers. Restricted this stage to 53 bits in `backend/engine/limits.py`, documented the narrower scope, and added a boundary test in `test_runtime.py`. Larger integers require a decimal-string wire representation before expansion.
- Low, fixed during test development: an initial trace-size test used a threshold that did not actually exhaust the budget. Replaced it with a deliberately large simulated statement state; the test now verifies the limit event and rollback to empty memory.
- Low, fixed: operator AST nodes have no location of their own. Validation now carries the nearest enclosing source location so unsupported arithmetic still identifies a line. Undefined-name messages also truncate very long identifiers to keep terminal diagnostics bounded; both behaviors are tested.
- Confirmed: aliases share an object ID; list mutation does not alter earlier snapshots; negative and invalid indexes behave correctly in runtime helpers. Tests also cover a cyclic reference without recursive graph traversal.
- Confirmed: whole-module validation rejects unsupported later statements before learner code executes. Runtime failures restore environment and heap while preserving the consumed work budget.
- Confirmed: expression/assignment functions contain explicit placeholders only. The default suite cannot be used as evidence that those language features are implemented. Walkthrough and acceptance targets explain the remaining work without supplying the solution.

## Remaining work

The learner must implement and test expression evaluation and assignment, add their own tests, and write their explanation. Afterward, review precedence, type checks, division/modulo errors, reference aliasing, source locations, and failed-statement rollback with real programs.

Process isolation, parent-enforced timeouts, concurrency caps, and hosting checks remain prerequisites for a public API. Current cooperative checks and loop rejection are suitable for this local scaffold; this is not a deployed sandbox. Calls, control flow, append, Node objects, React/SVG rendering, browser playback tests, CI, and public deployment remain later milestones.

The API client checks the response version and snapshot-array presence, not the entire JSON structure. Full boundary validation and frontend behavior tests should be added when the interface consumes real traces. No public smoke test or live URL exists yet.


## Learner literal checkpoint follow-up

Reviewed the literal branch in learner commit `66678bbb7232c14daca9102034687bb22efa1211`. All seven focused checks passed; they verify tagged values, unchanged variables/heap, evaluation ticks, and snapshot source lines. Promoted those checks into the default suite.

One infrastructure test was obsolete: it assumed arithmetic must always return IMPLEMENTATION_REQUIRED. The test now injects a test double to verify that diagnostic contract without depending on unfinished production functions. Updated default results: 82 passed, 15 skipped. No learner engine implementation was edited. Other expression branches await focused verification; assignment remains unfinished. Runtime helper calls currently omit the AST node, which can remove locations from helper-generated errors; cover this in the next diagnostic-focused checkpoint.
