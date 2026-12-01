"""Parse and validate everything before any runtime mutation occurs."""

import ast

from .errors import EngineError, limit_error
from .limits import Limits

ALLOWED = {
    ast.Module, ast.Assign, ast.Expr, ast.Name, ast.Constant, ast.List,
    ast.Subscript, ast.BinOp, ast.UnaryOp, ast.Load, ast.Store,
    ast.Add, ast.Sub, ast.Mult, ast.FloorDiv, ast.Mod, ast.UAdd, ast.USub,
}
RESERVED = {"Node", "range", "len", "print"}


def unsupported(node, message):
    raise EngineError("UNSUPPORTED_SYNTAX", message,
                      "Use simple assignments, literals, integer arithmetic, and list indexes.", node)


def parse_source(source, limits=None):
    limits = limits or Limits()
    try:
        size = len(source.encode("utf-8"))
    except UnicodeEncodeError:
        raise EngineError("SYNTAX_ERROR", "Source contains invalid Unicode.",
                          "Replace the invalid character.") from None
    if size > limits.source_bytes:
        raise limit_error("Source exceeds the byte limit.")
    try:
        tree = ast.parse(source, mode="exec")
    except SyntaxError as error:
        raise EngineError("SYNTAX_ERROR", error.msg[:500],
                          "Check punctuation and indentation near this location.",
                          line=error.lineno, column=error.offset) from None
    except (RecursionError, MemoryError):
        raise limit_error("Source is too complex to parse.") from None

    pending = [(tree, 0, None)]
    count = 0
    while pending:
        node, depth, parent_location = pending.pop()
        located = node if hasattr(node, "lineno") else parent_location
        count += 1
        if count > limits.ast_nodes or depth > limits.ast_depth:
            raise limit_error("AST size or nesting limit reached.", located)
        if type(node) not in ALLOWED:
            unsupported(located, f"{type(node).__name__} is not supported in this stage.")
        if isinstance(node, ast.Assign):
            if len(node.targets) != 1 or not isinstance(node.targets[0], (ast.Name, ast.Subscript)):
                unsupported(node, "Use one variable or list index as the assignment target.")
        if isinstance(node, ast.Name) and (node.id.startswith("__") or node.id in RESERVED):
            unsupported(node, "This name is reserved or unavailable in this stage.")
        if isinstance(node, ast.Constant):
            value = node.value
            if value is not None and type(value) not in (int, bool, str):
                unsupported(node, "Only integers, booleans, strings, and None are supported.")
            if type(value) is int and value.bit_length() > limits.integer_bits:
                raise limit_error("Integer literal exceeds the bit limit.", node)
            if type(value) is str and len(value) > limits.string_chars:
                raise limit_error("String literal exceeds the character limit.", node)
        if isinstance(node, ast.List) and len(node.elts) > limits.list_items:
            raise limit_error("List literal exceeds the item limit.", node)
        # Reverse children so errors follow source order.
        pending.extend((child, depth + 1, located) for child in reversed(list(ast.iter_child_nodes(node))))
    return tree
