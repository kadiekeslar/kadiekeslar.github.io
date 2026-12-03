# Current increment review: C arrays and pointers

December 1, 2026. This section supersedes the C scalar-only status in historical reviews below. First requested memory increment; structs/control flow/allocation, broader C++ and functional SML features remain subsequent work.

## Implementation and automated gates

- Parsed C local declarations, 1D fixed/inferred-size arrays, typed pointers, index and dereference lvalues, address-of, and bounded pointer arithmetic using hand-written IR. No compiler, source rewriting to Python, exec/eval, or host address access.
- Added distinct array/uninitialized/pointer values in the common schema-2 envelope. Python/C++/SML keep their existing schema-1 behavior. C's native integer range/grammar limits remain explicit.
- Actual C array semantics: independent fixed storage, no whole-array assignment, zero-filled tail of initializers, uninitialized locals, array decay, canonical cell targets, pointer copies and shared targets. Single implicit function scope is documented; native ABI/global/scope lifetime semantics are not claimed.
- Pointer targets identify scalar/pointer variables or exact array cells. Int-based pointee types are checked, including pointer-to-pointer and pointer arrays. NULL, invalid types, overflow, out-of-object arithmetic and invalid dereferences produce safe errors. One-past formation/moving back works; dereference fails. &* cancels without dereferencing NULL/one-past, as documented by the C standard.
- Address events do not pretend to read values. Named indirect writes retain actual changed storage plus through metadata for accurate narratives. Array decay identifies the base address rather than reading uninitialized cell 0.
- Transactions restore types as well as values/storage/events, preserving immutable snapshots. Source/token/depth/work/time/array/object/snapshot/trace budgets remain enforced.
- First gate: 17 array checks passed; next gate: 26 pointer checks passed. Full backend: **310 passed**, no skips. Existing Python behavior and learner expression/assignment files are preserved.
- Frontend: **75 passed**, TypeScript check and production build passed. Twenty real Flask fixtures shared with backend include pointer aliases, rewiring, multiple indirection, pointer arrays, NULL, uninitialized and one-past examples.
- Geometric checks cover exact target ports, no paths through other cells/objects, no shared active collinear segments in regression scenes, stable positions and distinct alias arrowheads. Containers use boundary endpoints; cell pointers enter reserved gaps at distinct ports. Scalar/pointer variable targets and one-past markers are separate. No structure-selection UI.

## Review findings

- Fixed parser EOF rewind so incomplete C ending on a newline reports line 2 rather than the preceding equals token.
- Kept lexer extensions opt-in for C, preserving the prior C++/SML subsets. Updated the obsolete array-unsupported expectation to a still-unsupported struct program.
- Distinguished base-address conversion from reading cell 0. Added direct event regression coverage.
- Spread alias pointer endpoints across cell ports, used smaller pointer arrowheads and moved C index labels clear of entry paths. Kept array-binding routes in the header, separate from cell-pointer entry lanes.
- Reference/array/pointer/uninitialized tags and metadata are validated before rendering. Schema 1 cannot silently accept schema-2 memory. Missing storage/variables, invalid offsets, corrupt targets and beyond-one-past positions are rejected.
- Reviewed semantic subset against [WG14 N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf), relevant sections noted in CONTRIBUTIONS.md. Restrictions include no pointer-to-whole-array, general casts, multidimensional/VLA, multiple declarators, function/block lifetimes, or general constant-expression null conversion. NULL is a built-in zero spelling for this teaching subset.
- No user-authored Python changes, portfolio edits, dependency additions or public deployment. Cooperative interpretation limits remain distinct from OS worker isolation required before hosting publicly.

## Live review

Verified in the actual local Vite -> Flask app, using edited source and real API traces:

- Array/pointer program: p starts at a[0], q points to a[1], p moves to a[1], and *p changes 8 -> 10 in that single cell. Separate arrows enter different ports of the same cell. Previous restores 8 and earlier pointer targets without shifting storage slots.
- Scalar aliases: p reassigned from x to y while alias keeps x; *p changed y 2 -> 7 and *alias changed x 1 -> 8. Returning to the previous snapshot restored x=1 while y stayed 7. Unrelated values faded instead of disappearing.
- Pointer chain: pp -> p -> x and **pp changed x 2 -> 8. The intermediate pointer values remained intact and were shown as read, not overwritten.
- One-past error: end = a + 2 for a two-cell array ended at a clearly marked empty position, not cell 1. *end failed on line 3; original array values 1,2 and the pointer remained visible.
- Uninitialized/NULL: int x showed not set; &x was allowed, writing through q initialized x to 5; later *p for p=NULL failed on line 5 without changing x or creating an arrow for NULL.
- Python regression: row/grid shared nested lists still produced an actual 1 -> 9 mutation and native timeline input restored the earlier 1. Old schema-1 traces continue to render.
- Native timeline input selected real saved C frames. Previous/Next and source highlights worked. A browser automation shortcut did not dispatch a range update, so timeline behavior was verified with the documented native value control; no product defect was inferred from that automation limitation.
- Desktop reviewed at 1280x900; narrow at 390x844 with document width 390. SVG scrolling remains inside the canvas. Reset temporary viewport overrides, saved a desktop screenshot, and kept the C example/tab and both local servers available at http://127.0.0.1:5173/.

Feature checkpoint committed as f7f7fce; [CodeLens CI passed](https://github.com/kadiekeslar/kadiekeslar.github.io/actions/runs/46781098890). Local final checks: 310 backend, 75 frontend, typecheck/build pass. No new execution features were added during this final browser review. Follow-up documentation commit records this evidence. C structs/control flow/allocation and the requested C++/SML expansions remain the next increments rather than completed features.

---

# Current checkpoint review: minimal workspace and language adapters

December 1, 2026. This section supersedes earlier UI/status statements; historical reviews follow below.

## Reviewed scope

The earlier small/debug-style view made values hard to scan, exposed object IDs, routed shared references ambiguously, and did not explain changes. The subsequent guided design still devoted too much space to lessons, cards, options and text. Per the user's latest direction, the final UI is one editable code pane and a large canvas, a short actual-step explanation, simple transport/timeline, and on-demand canvas/value aids.

Language registry separates dispatch from HTTP/rendering. Python delegates to the unchanged learner interpreter. C, C++, and SML have separate entry points and a shared bounded hand-written scalar parser/executor. Initial support is intentionally small: scalar integer declarations/bindings, reads, + - *, unary signs/~, reassignment or SML shadowing. No compilation/transpilation, submitted subprocess, exec/eval, libraries, I/O, loops or calls. Runtime errors restore the last committed state. Unsupported syntax is rejected before any statement commits. Full language compatibility is not claimed.

## Automated checkpoint

- Backend: 260 tests passed, no skips, including all original Python checks plus every new engine's expressions/events/locations/errors, detached snapshots, rollback and limits.
- Frontend: 56 tests passed; TypeScript and production build passed. Real Flask fixtures now cover all four languages as well as nested/shared/cyclic Python lists and rewiring.
- Geometric tests verify that regression scenes' routes avoid other objects/cells and don't share active collinear segments. Whole-trace planning keeps slots/canvas stable through allocations and backward replay.
- UI checks cover removal of selectors/modes, editable source, run, play/pause, timeline/backward restoration, ambiguity clarification, friendly error location and stale response cancellation.
- No changes to learner expressions.py/statements.py or portfolio files. Existing CodeLens GitHub Actions configuration is retained.

## Findings and limits

- Fixed during review: C/C++ `++`/`--` must not be reinterpreted as two separate plus/minus tokens; SML combined symbolic operators must not be silently split. Added lexical regression tests.
- Fixed detection false positives for Python variables named val/int. Strings/comments are excluded from distinctive syntax hints; oversized/invalid-Unicode sources are rejected before detection.
- SML narration describes shadowing as a new immutable binding. Raw name snapshots expose the latest binding only; closures/scoped identities need a richer trace before functions are enabled.
- New languages use a deliberate checked signed 32-bit teaching model. They do not simulate a particular native ABI or SML compiler. Division and collection/reference semantics are deferred rather than borrowed from Python.
- Stable routes can still cross at individual points in dense graphs; light clearance strokes distinguish those crossings. No claim that arbitrary graphs are planar. Large scenes can require canvas scrolling/zoom/focus.
- Detection uses conservative syntax hints, not a general classifier. Ambiguous syntax is clarified before execution. Unsupported distinctive syntax routes to its engine and returns an honest unsupported error.
- Future tree/node/graph/frame/lane layouts must use verified engine metadata; current lists remain cell-based memory views. No structure is guessed from variable names.
- Cooperative limits are not OS isolation. No public deployment in this checkpoint. Isolated workers, hard deadlines, memory/CPU/process/network/filesystem limits and bounded concurrency must pass before public deployment.
- No novice usability study or exhaustive accessibility/animation timing audit has been performed. User feedback on the local UI is the next gate before richer features.

## Live browser verification

Verified through the live Vite proxy and Flask API, not mocked browser data:

- Python shared array mutation: two names point to one list, the changed cell shows 8 -> 10, Previous restores 8, timeline End selects the completed state, and the highlighted line follows replay.
- Nested/shared program: row, matrix = [row, row, [5, [6]]], alias, two nested mutations, a new list, and alias[0] rewiring. Checked 1 -> 9, 6 -> 7, List 1 -> List 5, backward restoration, fading and Find this change. List 1 kept data-y 70 through later allocation/rewiring/replay.
- C and C++: ambiguity offered just those two for initialized int declarations; choosing each produced the actual score result 5 and read/write emphasis through the same frontend.
- SML: val bindings, arithmetic and ~ negation produced x = -6. Explanation correctly describes a new binding shadowing the old value.
- Repeated unchanged C code remembers the clarified language; editing invalidates it. Added a regression assertion.
- Bounds failure explains valid positions and the actual invalid index, preserves all original array values, and highlights line 2. Incomplete SML ending in a newline returns a helpful line-2 error, not a server failure.
- Play/Pause changes state; Previous/Next, timeline, selected values, zoom and focus use saved frames. No fake execution frames or requests for backward execution.
- Desktop layouts checked at 1440x1000 and 1280x900; narrow layout checked at 390x844. Editor/canvas are side by side on desktop, stacked on narrow screens, with no document-width overflow at 390. Large SVGs scroll inside the canvas to preserve readable cells. Temporary viewport overrides were reset.
- Saved a desktop preview screenshot. Kept the app tab and loopback Flask/Vite servers running at http://127.0.0.1:5173/ for user feedback before any richer language/structure work.

Final review fixes: robust end-of-file source locations, CRLF/CR token line handling, metadata validation, operator lexical boundaries, less crowded long labels, singular item counts, remembered ambiguity choice and a shorter completion caption. Six extra backend EOF/integer-boundary regressions bring the final local count to 260. Common errors.py handles token EOF locations; the learner's expressions.py and statements.py remain unchanged.

Checkpoint commit 58e1cc5 passed all three CodeLens CI jobs (backend Python 3.11/3.14 and frontend test/typecheck/build): [Actions run](https://github.com/kadiekeslar/kadiekeslar.github.io/actions/runs/46776494555). Final follow-up review/bug-fix commit triggers those same checks again. The unrelated pre-existing Opportunity Radar workflow remains outside scope.

---

# CodeLens backend scaffold review

Current status: expression diagnostic findings resolved in learner commit `86591ae`; name assignment passed in learner commit `1426307`; array-index assignment passed in learner commit 500a517; the first variables/arrays React interface is connected locally. Historical results below describe earlier checkpoints.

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


## Expression behavior and snapshot review on December 1 2026

Reviewed the real evaluator from learner commit `66678bb` on base `e0a9673`. No engine implementation was changed. The new tests run by default and preserve known failures rather than hiding them with skip/xfail.

| Check | Result |
| --- | --- |
| `python -m pytest tests/test_expression_behavior.py tests/test_expression_diagnostics.py tests/test_expression_memory.py tests/test_student_literals.py -q` | 76 passed, 9 failed |
| `python -m pytest -q` | 151 passed, 9 failed, 15 assignment-dependent learner targets skipped |
| Seven memory/reference checks within the focused suite | Passed |
| Engine diff against learner code | Empty |
| Whitespace check | Passed before commit |

Medium finding, open: runtime-generated errors lose the source location. Examples: missing, 1 + missing, [1][3], [][0], 1[0], [1][True], [1]['0'], integer-result overflow under a small configured budget, and heap exhaustion. Codes/statuses/messages are correct, but diagnostic line/column and terminal snapshot line/column are null. A future editor cannot highlight the failing expression.

The cause is omitted node arguments at expressions.py line 22 (read_name), line 71 (computed scalar), line 98 (allocate_list), and line 105 (read_index). Other scalar calls at lines 18, 86, and 89 should carry the current node consistently as well. All runtime helper signatures already accept node=None; the evaluator should provide the actual AST node. Direct division/type-error EngineError calls correctly include it and their location tests pass. This issue was explained to the learner before changes; no fix has been applied to their code.

Behavior checks passed for variables, arithmetic precedence/associativity, integer floor division/remainder with signs, unary operations, mixed/nested/empty lists, valid positive/negative/computed indexes, expected error codes, and configured runtime budgets. Seven memory tests passed for shared IDs, nested references, read events, source-aligned snapshots, earlier-state detachment, deterministic object IDs, independent requests, and rollback after partially allocating a failed expression.

Limit of verification: assignment is still a placeholder. Alias fixtures seed existing memory and mutation checks use runtime helpers explicitly. No passing result is claimed for user-program variable assignment or array-index assignment. Assignment teaching is deferred until the nine diagnostic regressions pass. Public execution isolation and deployment are still out of scope.


## Expression fix verification and assignment handoff

Reviewed learner commit `86591aeb84be99dedc831b11e3c47e795275d5fd`: all seven scalar/read_name/allocate_list/read_index calls carry the current AST node. The assistant did not alter expressions.py or statements.py. All nine missing-location regressions now pass; the earlier medium finding is closed.

| Check | Result |
| --- | --- |
| `python -m pytest tests/test_expression_behavior.py tests/test_expression_diagnostics.py tests/test_expression_memory.py tests/test_student_literals.py -q` | 85 passed, without --run-student |
| Full suite before new exercise | 160 passed, 15 pending assignment targets skipped |
| Full suite after adding test_student_assignments.py | 160 passed, 27 pending assignment targets skipped |
| Explicit new assignment exercise baseline | 12 expected failures at the intentionally unfinished assignment function |
| Engine diff in this assistant checkpoint | Empty |
| Whitespace check before commit | Passed |

The expression tests were already enabled by default and remain so. The added assignment tests are clearly marked student and gated by --run-student; they do not hide any completed expression behavior. Index assignment remains outside the active name-assignment exercise. Guidance explains environment writes, tagged references, change events, and interpreter-owned rollback/snapshots without providing the function implementation. Public process isolation, CI, interface work, and deployment remain later milestones.


## Name assignment verification and index-write handoff

Reviewed learner commit `1426307f803c45102428f0e4a81b4d9609448916`. All 12 name-assignment checks passed. Verified scalar/list values, RHS arithmetic and read-before-write events, independent scalar names, aliases sharing one heap object, correct source lines, preserved earlier snapshots, and error rollback. No learner engine code was edited.

The initial default suite had two failures in test_api.py: stale assertions expected x = 1 to return IMPLEMENTATION_REQUIRED/error. These were test defects after the learner's progress, not implementation defects. Explained the issue before changing tests, replaced the error case with a genuine undefined-name failure, asserted successful name assignment in request-isolation testing, and added an API value/write-event trace regression.

| Check | Result |
| --- | --- |
| Focused name assignments with --run-student | 12 passed |
| Broader engine with --run-student before marker updates | 14 passed, 1 expected pending index-write failure |
| Default suite after promoting completed checks and adding index targets | 187 passed, 12 pending index-write targets skipped |
| New opt-in index exercise baseline | 1 passed, 10 expected failures at the pending index branch |
| Assistant diff to engine implementation | Empty |
| Whitespace check | Passed before commit |

Removed the student marker from completed name tests and from the older engine file except its single pending index test. The index guide explains AST target fields, reuse of the already computed RHS, evaluation order, tagged reference/index inputs, runtime.write_index, object-cell changes, and rollback. It contains no completed function implementation. No new implementation issue was found in the name-assignment scope; index writes, public isolation, UI, CI, and deployment remain pending.


## Array assignments and first React integration review

Reviewed learner commit `500a517eeb3ede86985b04efaef4cc666eb5bb41`. All 38 remaining assignment tests and all 199 prior backend tests passed before frontend changes. Enabled every completed test by default and removed the automatic skip hook. The assistant left expressions.py and statements.py unchanged. Shared references, negative/computed indexes, invalid-target diagnostics, writes, snapshots, and rollback passed.

Built the local React/SVG interface after the user's explicit follow-up to start it now. Reviewed SPEC.md against the API, memory representation, trace timing, diagnostics, and frontend types; recorded results in FRONTEND_READINESS.md. Added runtime response validation and five real-API fixtures checked by both suites. Updated Flask health status and insertion-order JSON serialization without changing interpreter rules.

| Check | Result |
| --- | --- |
| Remaining assignment suite with legacy opt-in flag | 38 passed |
| Original backend suite before frontend integration | 199 passed |
| Final backend suite including shared contract fixtures | 204 passed, no skips |
| React/client/playback/visualization tests | 21 passed |
| TypeScript checking and production Vite build | Passed |
| Local HTTP/Vite proxy smoke | HTTP 200; real shared-reference mutation verified |
| Live browser desktop | Edited source reached backend, cell changed to 42, two aliases shared one array, backward step restored 20, bounds error preserved state and highlighted line |
| Narrow-screen UI | Playback buttons adjusted to a readable two-row layout; verified at 390px |
| Diff and whitespace | Checked before commit; no learner engine-rule changes or portfolio page edits |

Coverage includes forward/backward bounds, reset, play/pause/speed/end stopping, editing invalidation, stale-response rejection, reference/cycle rendering, selection, diagnostics, malformed responses, safe integers, and actual API fixture compatibility. The browser test used real Flask execution; frontend tests use the same API-generated fixtures rather than hand-authored animation frames.

Fixed two integration findings: a test depended on arbitrary JSON alias order, and mobile playback buttons were crowded. Tests now assert alias membership; Flask preserves creation order for stable variable positions; narrow screens use a two-row button layout. Consecutive value writes restart their short transition, and reduced-motion disables animation. Errors from unavailable or unreadable backends are visible rather than replaced by fake results.

The dedicated CodeLens GitHub Actions workflow runs backend jobs on Python 3.11/3.14 and frontend checks on Node 24. Local verification used Python 3.14.7 and Node 24.20.0. Remote results are available in the repository Actions workflow after push; local passing checks do not by themselves establish CI success.

Remaining limits: this is a local integration build. No public API worker isolation, deployment, or deployed smoke test exists yet. Linked lists/Node, calls, loops, append/len/print and further renderer kinds remain outside the current subset. The learner still needs personal tests and reflection. CSS animation smoothness/reduced-motion were implemented and inspected structurally; no quantitative frame timing or exhaustive accessibility audit was performed.

## ChatGPT continuation: structural visualization

Added snapshot-based structural classification and SVG rendering, automatic routing, and five focused topology tests. Existing interpreter and memory-renderer files are preserved. Tests and browser smoke checks were not run in this chat. General graphs use a simple grid, and large/dense graphs may still require routing improvements. Broader syntax support and public deployment remain pending.


## Portfolio video review — December 2, 2026

Scope: portfolio `index.html`, original `codelens-demo.mp4`, derived `codelens-demo-poster.jpg`, and prompt/review documentation. Existing portfolio content and CodeLens application files are preserved. The CodeLens entry added concurrently on main is reused rather than duplicated.

Validation: source/copied video SHA-256 hashes match; the 79.32-second H.264/AAC file fully decodes; native browser playback advances; collapsing the project pauses its video; the 390px mobile layout retains the full project details without clipping; desktop layout, project/demo/source destinations, direct project hash opening, and `git diff --check` were checked. The video has native playback/fullscreen controls, no autoplay, and no preload of the full media.
