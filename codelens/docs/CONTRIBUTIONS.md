# CodeLens learner contribution record

Only record work as personally implemented after the learner has written or meaningfully modified it. Hints, assistant-authored tests, and scaffold code are assistance, not learner implementation. Use this record to prepare the demo and reflection with evidence from code, tests, and commits.

## Current checkpoint

Expression evaluation passed all 85 focused checks after learner commit `86591aeb84be99dedc831b11e3c47e795275d5fd` fixed the seven runtime helper calls. All completed expression checks run by default. The assistant has not edited the learner's engine implementation. Name assignment also passed in learner commit `1426307`. Array-index assignment passed in learner commit `500a517`; the supported variables/arrays engine is now verified. The assistant-built React/SVG frontend is the current integration milestone. Personal tests and reflection are still to be supplied by the learner.

Run from `codelens/backend`, with the virtual environment active:

```sh
python -m pytest --run-student tests/test_student_index_assignments.py -q
```

All 12 name-assignment checks and 14 completed broader engine checks now run by default, alongside all 85 expression checks. The 12 index-write targets now pass and run by default too; the automatic skip hook has been removed.

## Ownership and evidence

| Part | Status | Learner evidence | Assistance |
| --- | --- | --- | --- |
| Literal evaluation | Seven focused checks passed | Commit 66678bb, evaluate_node Constant branch | Explanation, scalar helper, seven assistant-authored checks |
| Variable reads | Focused checks passed, including error locations | Commits 66678bb and 86591ae | Existing read_name helper |
| Name assignment | All 12 focused checks passed | Commit 1426307, execute_assignment Name branch | Walkthrough, environment/trace infrastructure, assistant-authored tests |
| Index assignment | All remaining checks passed | Commit 500a517, execute_assignment Subscript branch | ChatGPT explanation of target fields, evaluation order and write_index signature; runtime helper and tests |
| Arithmetic | Focused checks passed, including result-limit location | Commits 66678bb and 86591ae | Runtime helpers and broader acceptance targets |
| Arrays | Expression/reference/diagnostic checks passed; assignment separate | Commits 66678bb and 86591ae | Heap/index helpers and broader acceptance targets |

After each checkpoint, record the exact functions changed, tests personally written or modified, test commands/results, commit hash, and a short learner-authored explanation. Record assistance and fixes honestly. Do not fill in the learner's reflection on their behalf.

## Snapshot verification gates

- Literals: correct line events, empty environment/heap, and no memory writes.
- Variable reads: read events without unintended writes or new heap objects.
- Assignment: initial state, each value change, correct source line, and unchanged earlier snapshots.
- Arithmetic: computed assignment values and last committed state on failure.
- Arrays: stable IDs, aliases sharing one object, mutations appearing only in later snapshots, and invalid accesses preserving memory.

The literal gate passed. Its real-interpreter test verifies initial, four statement, and complete events with the correct lines and empty environment/heap throughout. Name-assignment value changes and shared list references are verified. Mutation through array-index assignments is now verified too, including negative/computed indexes, shared references, write events, old snapshots, invalid-target rollback, and RHS-first evaluation.


## Literal checkpoint verification on December 1 2026

- Learner implementation: imported ast and added a Constant branch that delegates to runtime.scalar and returns its tagged result. Broader expression branches are present in the learner commit but are not certified by these focused checks.
- Assistant follow-up: ran tests, promoted the seven passing literal checks into the default suite, and corrected an obsolete infrastructure test that assumed arithmetic would always remain unfinished. No learner implementation was rewritten.
- Results: seven focused literal checks passed; updated default suite passed 82 tests and skipped 15 remaining learner targets.
- Personal test authorship and reflection: none recorded yet. The learner should explain why literal evaluation returns a tagged value without writing to environment or heap, in their own words.


## Expression checkpoint verification on December 1 2026

Learner code under test remains commit `66678bb`; the assistant has not edited either engine implementation file. Added three assistant-authored regression test files for behavior, diagnostics, and memory. Combined with literal tests: 76 passed, 9 failed. Full default suite: 151 passed, 9 failed, 15 remaining learner targets skipped.

The nine failing cases return correct error codes but no source line/column. The learner's helper calls omit the AST node; carry it through so the runtime can identify the failing expression. See the current REVIEW.md findings for exact lines. This fix remains the learner's task, and assignment remains unfinished.

Seven memory checks pass. They establish expression-level allocation/reference identity, snapshot line events, unchanged old snapshots, request isolation, and rollback. Tests seed aliases and mutate through existing runtime helpers; they do not establish that learner-written assignments or index assignments work.

The learner should add their own explanation of how passing the AST node preserves useful error locations. Personal test authorship and reflection remain unrecorded; assistant-authored tests are not claimed as the learner's work.


## Expression fixes verified and assignment exercise prepared

Learner commit `86591ae` supplied all seven AST-node argument fixes. All 85 expression/literal checks now pass without an opt-in flag; all earlier source-location findings are resolved. The full default suite passed 160 tests before and after adding the next exercise. Skipped targets increased from 15 to 27 because 12 name-assignment exercises were added; no completed expression checks are skipped.

The learner owns expression dispatch, variable reads, integer arithmetic, unary operations, list creation/indexing, and these diagnostic fixes (commits 66678bb and 86591ae). Assistant-authored runtime helpers, tests, and walkthroughs are recorded separately. No learner-authored tests or reflection are yet recorded.

The learner's next work is execute_assignment for Name targets, not array-index targets. The assistant provided a guide and failing opt-in acceptance tests but left statements.py unchanged. After the learner implements it, run the focused assignment file, inspect snapshot writes and aliases, and record the learner's own explanation and tests before advancing.


## Name assignments verified and index exercise prepared

Learner commit `1426307` implements RHS evaluation, Name target storage, name write events, and return. All 12 focused checks passed, including arithmetic RHS expressions, reassignment snapshots, read/write ordering, two names sharing one list object, scalar independence, and failure preservation. The assistant left both engine implementation files unchanged.

The broader engine file had 14 passing name-based checks and one expected index-write failure. The assistant promoted all 26 completed checks to default regression coverage, corrected two obsolete API expectations, and added an API snapshot/write-event check. Final default results: 187 passed, 12 pending index-write targets skipped.

New index-write targets are assistant-authored: 10 currently fail at the pending branch and one failure-order check already passes due to the learner's correct RHS-first evaluation. The learner's next code goes in an ast.Subscript branch after the Name branch; use the existing value rather than evaluate the RHS twice. No learner-authored tests or reflection have been recorded yet.


## Array assignments and first frontend verified

The learner added the Subscript branch in commit `500a517eeb3ede86985b04efaef4cc666eb5bb41`, evaluating the target container/index and using runtime.write_index with the current target. All 38 remaining assignment checks and all 199 existing backend checks passed. The assistant did not rewrite expressions.py or statements.py.

Assistance received from ChatGPT in this project includes step-by-step AST explanations, function contracts, hints about node fields, runtime helper signatures and small call examples, diagnosis of missing node arguments, prepared acceptance tests, test execution, review, and scaffold code. The name/index implementation commits are learner contributions made with that help; they should not be described as unaided. No additional outside-chat assistance details have been provided here, so no external prompts or answers are invented.

The assistant then implemented the React editor, SVG variables/list/reference view, playback, API validation, shared fixtures, and frontend tests following the user's explicit instruction to start the interface. Also updated Flask health metadata/insertion-order serialization and added the dedicated CodeLens CI workflow. These are assistant-authored contributions, distinct from the learner's interpreter rules. Backend tests now total 204; frontend tests total 21.

The learner still needs to write or meaningfully modify tests and add their own demo/reflection explanation of aliasing, RHS-before-target order, AST source positions, write events, and immutable snapshots. Record any additional ChatGPT guidance actually used. The assistant has not authored that personal reflection.


## Minimal workspace and additional language checkpoint

The user redirected the in-progress educational redesign to a single minimal editor/canvas. The assistant implemented stable scene planning, larger cells, routed/animated references, changed/read emphasis, fading, trace-derived explanations, the minimal layout/controls, automatic language clarification, and tests. The earlier uncommitted guided UI was removed at the user's request.

The assistant also authored engine/languages (registry, separate entry points, bounded scalar parser/executor), additional-language tests and real API fixtures, documentation, and review. These are assistant contributions. The existing learner-authored Python expressions.py and statements.py are unchanged. Reusing shared runtime/recorder infrastructure is recorded rather than claiming the new language engines are independently written compilers.

SML shadowing, integer precision, language-specific unary syntax, lexical operator boundaries, validation before execution, rollback and immutable trace state were reviewed/tested with assistant help. No personal reflection or learner-authored tests are claimed by this change.


## C arrays and pointers increment

At the user's request to implement richer languages incrementally starting with C pointers/arrays, the assistant authored c_parser.py/c_memory.py, the C entry-point update, typed symbolic addresses/array storage, schema-2 validation, address/indirect-write events, exact-target rendering/routing/narratives, and regression tests/fixtures. The user-authored Python expressions.py and statements.py are unchanged. C++/SML stay at their prior scalar checkpoints; their requested expansions are not claimed as complete.

The assistant reviewed C array conversion, indexing, unary address/indirection, pointer arithmetic and initialization against WG14 N1570 sections 6.3.2.1, 6.5.2.1, 6.5.3.2, 6.5.6 and 6.7.9 (https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf). CodeLens is a bounded local-storage subset, not a conforming general compiler. Assistant-authored tests establish interpreted state/events and failure handling rather than native execution. Personal learner test authorship/reflection remain separate.
