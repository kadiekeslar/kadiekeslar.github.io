import ast

from .errors import EngineError
from .expressions import evaluate_expression


def execute_assignment(node, runtime):
    value = evaluate_expression(node.value, runtime)
    target = node.targets[0]

    if isinstance(target, ast.Name):
        runtime.environment[target.id] = value
        runtime.changes.append({
            "kind": "write",
            "name": target.id
        })
        return

    raise EngineError(
        "IMPLEMENTATION_REQUIRED",
        "Assignment target is not supported yet",
        "Start with variable assignments",
        node,
    )
