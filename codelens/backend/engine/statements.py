"""Learner-owned assignment logic. No hidden working solution is supplied."""

from .errors import EngineError


def execute_assignment(node, runtime):
    """TODO: evaluate the RHS, inspect the single target, then update runtime state.

    Start with ast.Name targets and append a change {kind: 'write', name: ...}.
    Copying a tagged reference must retain its object ID; do not clone its heap list.
    After basic assignments work, handle ast.Subscript targets with write_index.
    All expressions go through expressions.evaluate_expression for budget checks.
    The caller handles snapshots and rolls back a failed statement.
    """
    raise EngineError(
        "IMPLEMENTATION_REQUIRED", "Assignment handling is your implementation task.",
        "Implement name assignment after literal evaluation; see docs/ENGINE_WALKTHROUGH.md.", node,
    )
