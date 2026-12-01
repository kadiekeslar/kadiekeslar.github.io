# CodeLens learner contribution record

Only record work as personally implemented after the learner has written or meaningfully modified it. Hints, assistant-authored tests, and scaffold code are assistance, not learner implementation. Use this record to prepare the demo and reflection with evidence from code, tests, and commits.

## Current checkpoint

Literal evaluation in `backend/engine/expressions.py`, inside `evaluate_node`. Status: seven focused checks passed after pulling learner commit `66678bbb7232c14daca9102034687bb22efa1211` ("code i wrote myself"). The assistant has not modified the learner's engine implementation. Variable reads are the next checkpoint, not yet verified with focused tests.

Run from `codelens/backend`, with the virtual environment active:

```sh
python -m pytest --run-student tests/test_student_literals.py -q
```

Seven assistant-authored acceptance checks cover scalar tags, unchanged memory, work ticks, and source-aligned literal snapshots. All seven now pass and run in the default suite as regression tests. Negative literals such as `-3` require unary arithmetic and belong to a later checkpoint.

## Ownership and evidence

| Part | Status | Learner evidence | Assistance |
| --- | --- | --- | --- |
| Literal evaluation | Seven focused checks passed | Commit 66678bb, evaluate_node Constant branch | Explanation, scalar helper, seven assistant-authored checks |
| Variable reads | Code present; focused verification pending | Commit 66678bb, Name branch | Existing read_name helper |
| Assignment | Not started | None recorded yet | Placeholder and broader acceptance targets |
| Arithmetic | Code present; focused verification pending | Commit 66678bb, BinOp and UnaryOp branches | Runtime helpers and broader acceptance targets |
| Arrays | Code present; focused verification pending | Commit 66678bb, List and Subscript branches | Heap/index helpers and broader acceptance targets |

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
