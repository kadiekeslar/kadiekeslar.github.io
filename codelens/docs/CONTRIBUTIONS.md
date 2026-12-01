# CodeLens learner contribution record

Only record work as personally implemented after the learner has written or meaningfully modified it. Hints, assistant-authored tests, and scaffold code are assistance, not learner implementation. Use this record to prepare the demo and reflection with evidence from code, tests, and commits.

## Current checkpoint

Expression evaluation passed all 85 focused checks after learner commit `86591aeb84be99dedc831b11e3c47e795275d5fd` fixed the seven runtime helper calls. All completed expression checks run by default. The assistant has not edited the learner's engine implementation. The active exercise is now name assignment in `backend/engine/statements.py`; see ASSIGNMENT_CHECKPOINT.md.

Run from `codelens/backend`, with the virtual environment active:

```sh
python -m pytest --run-student tests/test_student_assignments.py -q
```

The 12 assistant-authored assignment checks intentionally remain opt-in while statements.py is a placeholder. The completed 85 expression checks, including literals, unary arithmetic, references, and diagnostics, run in the default suite.

## Ownership and evidence

| Part | Status | Learner evidence | Assistance |
| --- | --- | --- | --- |
| Literal evaluation | Seven focused checks passed | Commit 66678bb, evaluate_node Constant branch | Explanation, scalar helper, seven assistant-authored checks |
| Variable reads | Focused checks passed, including error locations | Commits 66678bb and 86591ae | Existing read_name helper |
| Assignment | Active learner exercise; not implemented | None recorded yet | Walkthrough, placeholder, and 12 new focused targets |
| Arithmetic | Focused checks passed, including result-limit location | Commits 66678bb and 86591ae | Runtime helpers and broader acceptance targets |
| Arrays | Expression/reference/diagnostic checks passed; assignment separate | Commits 66678bb and 86591ae | Heap/index helpers and broader acceptance targets |

After each checkpoint, record the exact functions changed, tests personally written or modified, test commands/results, commit hash, and a short learner-authored explanation. Record assistance and fixes honestly. Do not fill in the learner's reflection on their behalf.

## Snapshot verification gates

- Literals: correct line events, empty environment/heap, and no memory writes.
- Variable reads: read events without unintended writes or new heap objects.
- Assignment: initial state, each value change, correct source line, and unchanged earlier snapshots.
- Arithmetic: computed assignment values and last committed state on failure.
- Arrays: stable IDs, aliases sharing one object, mutations appearing only in later snapshots, and invalid accesses preserving memory.

The literal gate passed. Its real-interpreter test verifies initial, four statement, and complete events with the correct lines and empty environment/heap throughout. Variable-value changes and array-memory changes are not yet verified: assignment remains unfinished, and those gates will be tested separately.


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
