"""Errors that can safely be returned to learners."""


def location(node, source):
    if node is None:
        return None, None
    line = getattr(node, "lineno", None)
    if line is None:
        return None, None
    # AST columns count UTF-8 bytes; editor columns count characters.
    lines = source.splitlines()
    # Token parsers can report EOF on the empty line after a trailing newline.
    text = lines[line - 1] if 0 < line <= len(lines) else ""
    prefix = text.encode("utf-8")[:node.col_offset].decode("utf-8")
    return line, len(prefix) + 1


class EngineError(Exception):
    def __init__(self, code, message, hint, node=None, *, line=None, column=None):
        super().__init__(message)
        self.code = code
        self.message = message
        self.hint = hint
        self.node = node
        self.line = line
        self.column = column

    def diagnostic(self, source):
        line, column = location(self.node, source)
        return {
            "code": self.code,
            "message": self.message,
            "hint": self.hint,
            "line": self.line if self.line is not None else line,
            "column": self.column if self.column is not None else column,
        }


def limit_error(message, node=None):
    return EngineError("EXECUTION_LIMIT", message, "Use a smaller program or value.", node)
