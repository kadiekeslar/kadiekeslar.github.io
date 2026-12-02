"""C local declarations/lvalues, parsed into bounded IR, never host code."""
from dataclasses import dataclass
import re

from ..errors import limit_error
from .scalars import Expression, Parser, unsupported

LEXEME = re.compile(r"[A-Za-z_][A-Za-z_0-9]*|[0-9]+|[=;,+*&(){}\[\]\-]")
HINT = "Use local int variables, one-dimensional arrays, pointers, and assignments. Structs, allocation, and control flow are the next stages."


@dataclass(frozen=True)
class CStatement:
    token: object
    target: Expression | None
    value: Expression | None = None
    depth: int | None = None  # None means assignment; 0 int, 1 int*, ...
    array: bool = False
    length: int | None = None
    items: tuple | None = None


class CParser(Parser):
    def __init__(self, source, runtime):
        super().__init__(source, runtime, lexeme=LEXEME)

    def expression(self, minimum=0, depth=0):
        if depth > self.runtime.limits.ast_depth:
            raise limit_error("Expression nesting limit reached.", self.current)
        token = self.take()
        if token.text == "(":
            left = self.expression(depth=depth + 1)
            self.take(")")
        elif token.text in ("+", "-", "*", "&"):
            left = Expression(token, "unary", token.text, (self.expression(30, depth + 1),))
        elif token.text.isascii() and token.text.isdecimal():
            if len(token.text) > 10 or (len(token.text) > 1 and token.text.startswith("0")):
                raise unsupported(token, "Use decimal integers without leading zeros, within the signed 32-bit range.")
            left = Expression(token, "literal", int(token.text))
        elif token.text == "NULL":
            left = Expression(token, "null", 0)
        elif re.fullmatch(r"[A-Za-z][A-Za-z_0-9]*", token.text):
            # Reuse the existing identifier/reserved-word validation.
            self.index -= 1
            left = Expression(token, "name", self.name())
        else:
            raise unsupported(token, "Expected an integer, pointer expression, or variable.")
        precedence = {"+": 10, "-": 10, "*": 20}
        while True:
            if self.current.text == "[" and minimum <= 40:
                bracket = self.take("[")
                index = self.expression(depth=depth + 1)
                self.take("]")
                left = Expression(bracket, "index", None, (left, index))
            elif self.current.text in precedence and precedence[self.current.text] >= minimum:
                op = self.take()
                right = self.expression(precedence[op.text] + 1, depth + 1)
                left = Expression(op, "binary", op.text, (left, right))
            else:
                break
            if self.size(left) > self.runtime.limits.ast_depth:
                raise limit_error("Expression nesting limit reached.", token)
        return left

    def parse(self):
        program = []
        wrapper = [t.text for t in self.tokens[:5]] == ["int", "main", "(", ")", "{"]
        if wrapper:
            for word in ["int", "main", "(", ")", "{"]:
                self.take(word)
        while self.current.text not in ("}", "<end>"):
            token = self.current
            if wrapper and token.text == "return":
                self.take("return"); self.take("0"); self.take(";")
                program.append(CStatement(token, None))
                if self.current.text != "}":
                    raise unsupported(self.current, "Only a final return 0 is supported in main.")
                break
            if token.text == "int":
                self.take("int")
                depth = 0
                while self.current.text == "*":
                    self.take("*"); depth += 1
                    if depth > self.runtime.limits.ast_depth:
                        raise limit_error("Pointer type nesting limit reached.", token)
                name_token = self.current
                name = self.name()
                if name == "NULL":
                    raise unsupported(name_token, "NULL is reserved for the null pointer constant.")
                target = Expression(name_token, "name", name)
                array = self.current.text == "["
                length = None
                items = None
                value = None
                if array:
                    self.take("[")
                    if self.current.text != "]":
                        size = self.take()
                        if not re.fullmatch(r"0|[1-9][0-9]{0,9}", size.text):
                            raise unsupported(size, "Array lengths must be decimal integer literals in this stage.")
                        length = int(size.text)
                    self.take("]")
                    if self.current.text == "=":
                        self.take("="); self.take("{")
                        values = []
                        if self.current.text == "}":
                            raise unsupported(self.current, "Use {0} to zero-initialize an array.")
                        while True:
                            values.append(self.expression())
                            if len(values) > self.runtime.limits.list_items:
                                raise limit_error("Array initializer item limit reached.", token)
                            if self.current.text != ",":
                                break
                            self.take(",")
                            if self.current.text == "}":
                                break
                        self.take("}")
                        items = tuple(values)
                    if length is None and items is None:
                        raise unsupported(token, "An array needs a fixed size or an initializer.")
                elif self.current.text == "=":
                    self.take("="); value = self.expression()
                program.append(CStatement(token, target, value, depth, array, length, items))
            else:
                target = self.expression()
                if not (target.kind in ("name", "index") or target.kind == "unary" and target.value == "*"):
                    raise unsupported(target.token, "Assign to a variable, array cell, or dereferenced pointer.")
                self.take("=")
                program.append(CStatement(token, target, self.expression()))
            self.take(";")
        if wrapper:
            self.take("}")
        self.take("<end>")
        return program
