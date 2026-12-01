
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

    if isinstance(target, ast.Subscript):
        reference = evaluate_expression(target.value, runtime)
        index = evaluate_expression(target.slice, runtime)
        runtime.write_index(reference, index, value, target)
        return

    raise EngineError(
        "IMPLEMENTATION_REQUIRED",
        "Assignment target is not supported yet",
        "Start with variable assignments",
        node,
    )
