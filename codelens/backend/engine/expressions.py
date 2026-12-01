"""Learner-owned work. Start here after reading ENGINE_WALKTHROUGH.md."""

from .errors import EngineError


def evaluate_expression(node, runtime):
    """All recursive evaluation must use this wrapper so each visit is bounded."""
    runtime.tick(node)
    return evaluate_node(node, runtime)


def evaluate_node(node, runtime):
    """TODO: return a tagged value for Constant, Name, BinOp, UnaryOp, List, Subscript.

    Use runtime.scalar/read_name/allocate_list/read_index for runtime operations.
    Recurse through evaluate_expression, never evaluate_node directly.
    Arithmetic accepts kind='int' only; reject booleans and references.
    Raise EngineError with the failing AST node for type or division errors.
    Do not record snapshots here: the interpreter does that after each statement.
    """
    raise EngineError(
        "IMPLEMENTATION_REQUIRED", "Expression evaluation is your next implementation task.",
        "Start with ast.Constant, then ast.Name; see docs/ENGINE_WALKTHROUGH.md.", node,
    )
