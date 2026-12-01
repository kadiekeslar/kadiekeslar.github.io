# Implementing name assignments in CodeLens

Completed checkpoint: learner commit `1426307` passes all 12 name-assignment checks. They now run by default. Continue with INDEX_ASSIGNMENT_CHECKPOINT.md; the explanation below records the completed exercise.

Expression checkpoint passed in learner commit `86591ae`: all 85 focused expression/literal checks passed, including source locations. These checks already run by default without --run-student. Next implement only assignments to names; index assignment is a separate follow-up exercise.

## Where your code goes

Open `backend/engine/statements.py`. Add your implementation inside `execute_assignment(node, runtime)`, after the docstring and before the existing IMPLEMENTATION_REQUIRED error. Keep that error as the fallback for targets you have not implemented. Add the imports you need for ast node checks and your completed expression evaluator. The assistant has left this file untouched.

`node` is an ast.Assign already checked by the parser. It has a single target in node.targets and a right-hand-side expression in node.value. `runtime` is the current memory and change history. The function updates memory and returns None; unlike an expression, it does not return the computed value to the caller.

Inspect an example from codelens/backend:

```sh
python -c 'import ast; print(ast.dump(ast.parse("x = 2 + 3"), indent=2))'
```

Find the Assign, its target Name, the target's id, and the BinOp under value. That BinOp is the input to the expression evaluator you already implemented. It should produce a tagged integer with value 5.

## Tools you need

| Tool | Purpose |
| --- | --- |
| expressions.evaluate_expression(expression_node, runtime) | Evaluate the right-hand side, charge ticks, preserve errors, and return a tagged value. Use the wrapper rather than calling evaluate_node directly. |
| runtime.environment | Dictionary mapping variable names to tagged values. This is where a name assignment stores or replaces its value; there is no write_name method. |
| runtime.changes | List of changes since the previous snapshot. Append a variable write record such as {"kind": "write", "name": "x"} after the assignment succeeds. |
| runtime.read_name(name, node) | Already used by your evaluator for RHS reads. It is not used to find a new assignment target: that name may not exist yet. |
| runtime.scalar / allocate_list | Already called by your evaluator. Do not wrap an evaluated result in scalar again or allocate a duplicate list when assigning a reference. |
| runtime.write_index(reference, index, value, node) | For the later index-assignment checkpoint, not needed for name targets now. |

## Work out the sequence

In your own code, identify the single target and ensure it is a Name. Evaluate the right-hand side through your expression wrapper. Use the target's id as the environment key, store the returned tagged value, and record the successful write. Evaluation must happen before the environment changes; otherwise x = x + 1 can accidentally read a replacement instead of the old value.

For x = 2 followed by x = x + 3, predict x=2 after the first statement and x=5 after the second. The second event should contain a read of x followed by a write of x. Initial memory is empty, and the first snapshot must still show 2 after execution ends.

For a = [3, 4] followed by b = a, both names should contain a reference to o1 and the heap should contain one list. The tagged reference describes the same object; allocating another list would break that relationship. For scalars, later replacing x does not replace y after y = x.

## What the interpreter already handles

Do not make HTTP responses, catch errors to hide them, or record snapshots inside the assignment function. The interpreter checkpoints memory, invokes this function, records a successful statement snapshot, or rolls back and records an error. Let evaluator errors propagate so x = missing or x = 1 // 0 preserves the previous x and identifies the failing expression.

## Focused tests

From codelens/backend with the virtual environment active:

```sh
python -m pytest --run-student tests/test_student_assignments.py -q
```

The 12 assistant-authored acceptance checks cover scalar/list values, reassignment, read-before-write ordering, independent scalar names, shared heap references, detached snapshots, error locations, and preserved state after failure. They now run in the default suite after the learner completed name assignment. Run this file explicitly while working; the larger test_student_engine.py also contains a later index-write exercise.

Start with the x = 2 case using -k name_assignment. Then enable the full focused file and add a test of your own. Do not proceed to index assignments until these checks pass. Record your reasoning and personal tests in CONTRIBUTIONS.md; the assistant should not write your reflection for you.
