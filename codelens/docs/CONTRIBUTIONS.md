# CodeLens learner contribution record

Only record work as personally implemented after the learner has written or meaningfully modified it. Hints, assistant-authored tests, and scaffold code are assistance, not learner implementation. Use this record to prepare the demo and reflection with evidence from code, tests, and commits.

## Current checkpoint

Literal evaluation in `backend/engine/expressions.py`, inside `evaluate_node`. Status: awaiting the learner's first implementation. No learner-written engine code has been observed yet. Do not move to variable reads until the literal checkpoint passes.

Run from `codelens/backend`, with the virtual environment active:

```sh
python -m pytest --run-student tests/test_student_literals.py -q
```

Seven assistant-authored acceptance checks cover scalar tags, unchanged memory, work ticks, and source-aligned literal snapshots. They fail at `IMPLEMENTATION_REQUIRED` before the learner implements literals. Negative literals such as `-3` require unary arithmetic and belong to a later checkpoint.

## Ownership and evidence

| Part | Status | Learner evidence | Assistance |
| --- | --- | --- | --- |
| Literal evaluation | Awaiting implementation | None recorded yet | Explanation, runtime scalar helper, seven acceptance checks |
| Variable reads | Not started | None recorded yet | Existing read_name helper; guidance follows literals |
| Assignment | Not started | None recorded yet | Placeholder and broader acceptance targets |
| Arithmetic | Not started | None recorded yet | Placeholder and broader acceptance targets |
| Arrays | Not started | None recorded yet | Heap/index helpers and broader acceptance targets |

After each checkpoint, record the exact functions changed, tests personally written or modified, test commands/results, commit hash, and a short learner-authored explanation. Record assistance and fixes honestly. Do not fill in the learner's reflection on their behalf.

## Snapshot verification gates

- Literals: correct line events, empty environment/heap, and no memory writes.
- Variable reads: read events without unintended writes or new heap objects.
- Assignment: initial state, each value change, correct source line, and unchanged earlier snapshots.
- Arithmetic: computed assignment values and last committed state on failure.
- Arrays: stable IDs, aliases sharing one object, mutations appearing only in later snapshots, and invalid accesses preserving memory.

Only the literal gate is active now. Add focused tests and discuss results when each later gate becomes active.
