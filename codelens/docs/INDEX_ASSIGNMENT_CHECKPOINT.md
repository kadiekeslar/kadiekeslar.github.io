# Implementing array index assignments

Completed learning checkpoint: learner commit 500a517 passed the index-assignment tests. The explanation below records the guidance received; all completed tests now run by default.

Name assignment passed all 12 focused checks in learner commit `1426307`. Fourteen broader engine checks also passed; only the old index-write exercise remained unfinished. Name writes, RHS reads, shared references, and detached snapshots are verified. This exercise adds list mutation without replacing the learner's existing assignment code.

## Where to work

In backend/engine/statements.py, keep the existing RHS evaluation and Name branch. Add a branch for ast.Subscript after the Name branch and before the fallback error. The right-hand side is already evaluated once into value at the start of the function; reuse it rather than evaluating it again.

Inspect the target for a[1] = 9:

```sh
python -c 'import ast; print(ast.dump(ast.parse("a[1] = 9"), indent=2))'
```

The target is a Subscript. Its value is the container expression (a), and its slice is the index expression (1). These are AST expressions, not yet a list reference or integer value.

## Runtime tools

Use evaluate_expression with target.value and target.slice to obtain the tagged list reference and tagged index. Do this after the existing RHS evaluation. Even when the index is a literal, use the evaluator so expressions such as a[i + 1] work and retain work-budget checks.

The existing helper has this interface:

```python
runtime.write_index(reference, index, value, node)
```

It takes the tagged container reference, tagged integer index, already computed RHS value, and an AST node identifying the target. Use the Subscript target for the node argument. It checks the container type, integer index type, negative indexes, and bounds; mutates the existing heap object; and records the objectId/index write event. Do not write another event for this mutation or create another list object.

Return None after a successful write. Do not replace runtime.environment[a], catch errors to conceal them, or create snapshots yourself. The interpreter records the new memory after success and restores the prior state after failure, including any temporary list allocations on the RHS.

## Predict the trace

For a = [1], b = a, and a[0] = 9, both names must still reference o1. The final heap cell is 9, while earlier snapshots retain 1. The mutation event contains a read of a followed by a write with objectId o1 and index 0. It is an object-cell write rather than a variable-name write.

For a[i] = a[0] + 3, the RHS reads happen first, followed by container/index reads and the write. For a[missing] = 1 // 0, division by zero must be reported before attempting to read missing.

## Test this checkpoint

From codelens/backend with the virtual environment active:

```sh
python -m pytest --run-student tests/test_student_index_assignments.py -q
```

All 11 assistant-authored targets and the earlier index-write regression now pass and run by default after learner commit 500a517. Start with a[0] = 9, then cover negative/computed indexes, aliases, invalid types/bounds, and rollback. Add a meaningful test of your own and record your own explanation; do not claim the assistant-authored test suite as personal test implementation.
