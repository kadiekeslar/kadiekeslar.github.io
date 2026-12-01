# Understanding the CodeLens execution engine

Your implementation belongs in `backend/engine/expressions.py` and `backend/engine/statements.py`. The surrounding code handles validation, memory storage, snapshots, and HTTP. You will supply the rules that give the AST meaning.

## Follow one request

For source `x = 2 + 3`, the route calls `execute(source)`. The interpreter creates an empty Runtime and records an initial snapshot. The parser builds an AST and checks every node against an allowlist before any statement can change memory. The interpreter then calls your assignment function. After that function succeeds, the interpreter records a statement snapshot with its source location and eventually a complete event.

If your function raises `EngineError`, the interpreter restores the checkpoint from before that statement and records a terminal error with the failing location. Earlier snapshots remain available. Invalid syntax or unsupported features stop the program before your functions run.

Read the AST yourself from `codelens/backend`:

```sh
python -c 'import ast; print(ast.dump(ast.parse("x = 2 + 3"), indent=2))'
```

Find the Assign node, its targets list, the BinOp in its value, and the two Constants. The parser has already applied precedence: your evaluator follows the tree rather than splitting strings or parsing operators itself. See the [Python AST documentation](https://docs.python.org/3/library/ast.html) for node fields.

## First checkpoint with literals and names

Implement `evaluate_node` for `ast.Constant`. A runtime value is tagged, for example `{"kind": "int", "value": 2}`, rather than a bare Python integer. The helper `runtime.scalar(...)` constructs this representation and checks value limits. Decide which field on Constant contains the literal and return the helper's result.

For `ast.Name`, use the node's identifier with `runtime.read_name(...)`. That helper produces an `UNDEFINED_NAME` error and records reads. Pass the AST node so a failure points to the correct expression.

You can test expression handling without completing assignment by calling `evaluate_expression` on `ast.parse("2").body[0].value` and a fresh Runtime. Add a test for an undefined name. Do not use `exec`, `eval`, or Python globals as a shortcut.

## Second checkpoint with name assignment

Implement `execute_assignment` for a single Name target. Think through these questions before writing it:

1. Which field contains the expression on the right?
2. Which evaluator wrapper should visit that expression and charge its work budget?
3. Which field on the target contains the variable's spelling?
4. Where does the resulting tagged value belong in the environment?
5. What `write` change should the snapshot use to emphasize this variable?

Use `runtime.environment` and `runtime.changes` for the final write. Do not record a snapshot yourself. Start with `x = 2`, then `x = 2\ny = x`, then reassignment. Compare the initial, statement, and complete events. Make sure a failed right-hand side does not overwrite an existing variable.

## Third checkpoint with arithmetic

Handle `ast.BinOp` and `ast.UnaryOp`. Recursively visit operands through `evaluate_expression`, which charges a tick on every visit; direct recursion into `evaluate_node` bypasses that protection. Inspect operator node types rather than turning operators into strings to evaluate.

Only tagged integers support arithmetic. Booleans have their own tag even though Python treats bool as an int subclass. Decide where to check operand tags and where to construct the bounded result. For floor division and remainder, detect a zero divisor and raise `EngineError("DIVISION_BY_ZERO", message, hint, node)`. For incompatible types, use `TYPE_ERROR`. Keep the node at the expression that actually failed.

Predict `2 + 3 * 4`, `-7 // 2`, and `7 % 3` before testing. Add tests for arithmetic on True, a string, a reference, and a result that exceeds the integer bit budget. The validator rejects unsupported operators, but your dispatcher should still have a clear fallback error.

## Fourth checkpoint with simple arrays

For `ast.List`, evaluate elements in order and pass their tagged values to `runtime.allocate_list(...)`. It returns a reference such as `{"kind": "ref", "id": "o1"}`. For `ast.Subscript` reads, evaluate the container and index, then use `runtime.read_index(...)`. Valid negative indexes already work in the helper.

For `a = [3, 4]\nb = a`, predict the environment and heap. There should be two names but one heap object. Copying a reference retains its ID; allocating another list for `b` would break aliasing.

After name assignment and list reads work, extend assignment for a Subscript target. Preserve Python's order: evaluate the right-hand side before the target's container and index, then use `runtime.write_index(...)`. No append, slicing, or loops are needed yet.

For `a = [1]\nb = a\na[0] = 9`, the final a and b arrows should eventually point to the same updated object. The earlier snapshot must still contain 1. Add a test proving an invalid index leaves the list unchanged.

## Run your acceptance targets

```sh
python -m pytest --run-student tests/test_student_engine.py -q
python -m pytest --run-student tests/test_student_engine.py -k integer_expression -q
```

These are explicitly skipped by the default suite while your functions are placeholders. Enabled now, they fail because real execution is not implemented. They are examples of expected behavior, not a complete test suite for your contribution. Add at least one test per implementation decision and explain what mistake it catches.

The infrastructure tests use small test doubles to check sequencing and rollback. Those doubles do not interpret Python and do not mean assignment support is finished.

## Explain the engine in your own words

After implementing it, replace the prompts below with your own explanation and link the tests you wrote:

- How does a Name read differ from an assignment target?
- Why does multiplication execute before addition in `2 + 3 * 4`?
- Why do b and a share a list but reassigned integers do not change each other?
- Why does backward stepping need detached snapshots?
- What must happen if an assignment fails after partially allocating a list?
- Where do work ticks get charged, and what would bypass them?

Keep your implementation and explanation in your own commit so your contribution is easy to identify. We will review it together before adding loops, linked lists, or SVG playback.
