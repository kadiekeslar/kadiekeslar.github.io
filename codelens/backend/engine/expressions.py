
"""Expression evaluation for CodeLens."""

import ast

from .errors import EngineError


def evaluate_expression(node, runtime):
    runtime.tick(node)
    return evaluate_node(node, runtime)


def evaluate_node(node, runtime):

    # Constants such as 5, True, or None
    if isinstance(node, ast.Constant):
        return runtime.scalar(node.value,node)

    # Variables such as x or arr
    if isinstance(node, ast.Name):
        return runtime.read_name(node.id,node)

    # Arithmetic such as x + 5
    if isinstance(node, ast.BinOp):
        left = evaluate_expression(node.left, runtime)
        right = evaluate_expression(node.right, runtime)

        if left["kind"] != "int" or right["kind"] != "int":
            raise EngineError(
                "TYPE_ERROR",
                "Arithmetic requires integers",
                "Make sure both values are integers",
                node,
            )

        a = left["value"]
        b = right["value"]

        if isinstance(node.op, ast.Add):
            result = a + b

        elif isinstance(node.op, ast.Sub):
            result = a - b

        elif isinstance(node.op, ast.Mult):
            result = a * b

        elif isinstance(node.op, (ast.FloorDiv, ast.Mod)):
            if b == 0:
                raise EngineError(
                    "DIVISION_BY_ZERO",
                    "Cannot divide by zero",
                    "Use a nonzero divisor",
                    node,
                )

            if isinstance(node.op, ast.FloorDiv):
                result = a // b
            else:
                result = a % b

        else:
            raise EngineError(
                "UNSUPPORTED_OPERATOR",
                "This operator is not supported",
                "Use a supported arithmetic operator",
                node,
            )

        return runtime.scalar(result, node)

    # Negative or positive numbers
    if isinstance(node, ast.UnaryOp):
        operand = evaluate_expression(node.operand, runtime)

        if operand["kind"] != "int":
            raise EngineError(
                "TYPE_ERROR",
                "Unary arithmetic requires an integer",
                "Use an integer value",
                node,
            )

        if isinstance(node.op, ast.USub):
            return runtime.scalar(-operand["value"],node)

        if isinstance(node.op, ast.UAdd):
            return runtime.scalar(operand["value"],node)

    # Lists such as [1, 2, 3]
    if isinstance(node, ast.List):
        values = []

        for element in node.elts:
            values.append(evaluate_expression(element, runtime))

        return runtime.allocate_list(values,node)

    # List indexing such as arr[1]
    if isinstance(node, ast.Subscript):
        array = evaluate_expression(node.value, runtime)
        index = evaluate_expression(node.slice, runtime)

        return runtime.read_index(array, index,node)

    raise EngineError(
        "UNSUPPORTED_EXPRESSION",
        "This expression is not supported",
        "Use a supported Python expression",
        node,
    )
