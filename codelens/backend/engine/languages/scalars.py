"""Bounded, hand-written parser/IR for the first C/C++/SML scalar subsets.

No compiler, subprocess, Python AST translation, exec, or eval. Language entry
points supply syntax policy; the shared executor only understands this tiny IR.
"""
from dataclasses import dataclass
import re

from ..errors import EngineError, limit_error
from ..snapshots import TraceRecorder
from ..values import Runtime


@dataclass(frozen=True)
class Token:
    text: str
    lineno: int
    col_offset: int


@dataclass(frozen=True)
class Expression:
    token: Token
    kind: str
    value: object
    children: tuple = ()


@dataclass(frozen=True)
class Statement:
    token: Token
    name: str | None
    expression: Expression
    declaration: bool


# Only ASCII names and decimal integer literals in this first subset.
LEXEME = re.compile(r"[A-Za-z_][A-Za-z_0-9]*|[0-9]+|[=;+*(){}~\-]")
C_RESERVED = set("int main return if else while for do switch case break continue const void char float double struct sizeof typedef unsigned signed long short static extern volatile auto register enum union goto default inline restrict _Bool class public private new delete bool true false namespace using template virtual this nullptr".split())
SML_RESERVED = set("val fun fn let in end if then else case of datatype type exception raise handle local open infix infixr nonfix rec and as op while do true false div mod o before".split())
HINT = "Start with initialized integer variables and +, -, *, or parentheses. Arrays and control flow in this language come later."


def unsupported(token, message):
    return EngineError("UNSUPPORTED_SYNTAX", message, HINT, token)


def tokenize(source, runtime, sml, lexeme=LEXEME):
    try:
        if len(source.encode("utf-8")) > runtime.limits.source_bytes:
            raise limit_error("Source exceeds the byte limit.")
    except UnicodeEncodeError:
        raise EngineError("SYNTAX_ERROR", "Source contains invalid Unicode.", "Replace the invalid character.") from None
    source = source.replace("\r\n", "\n").replace("\r", "\n")
    tokens = []
    offset = 0
    line = 1
    column = 0
    comment_depth = 0
    while offset < len(source):
        runtime.tick()
        text = source[offset:]
        length = 1
        if comment_depth:
            if sml and text.startswith("(*"):
                comment_depth += 1
                length = 2
            elif text.startswith("*)" if sml else "*/"):
                comment_depth -= 1
                length = 2
        elif text.startswith("(*" if sml else "/*"):
            comment_depth = 1
            length = 2
        elif not sml and text.startswith("//"):
            newline = source.find("\n", offset)
            length = (len(source) if newline == -1 else newline) - offset
        elif source[offset].isspace():
            pass
        else:
            if (not sml and text.startswith(("++", "--"))) or (sml and re.match(r"[=+*~\-]{2}", text)):
                raise unsupported(Token(text[:2], line, column), "This combined operator isn't supported. Use spaces between separate operators.")
            match = lexeme.match(source, offset)
            if not match:
                raise unsupported(Token(source[offset], line, column), f"The character {source[offset]!r} isn't supported in this subset.")
            word = match.group()
            tokens.append(Token(word, line, column))
            if len(tokens) > runtime.limits.ast_nodes:
                raise limit_error("Program token limit reached.", tokens[-1])
            length = len(word)
        piece = source[offset:offset + length]
        if "\n" in piece:
            line += piece.count("\n")
            column = len(piece.rsplit("\n", 1)[1].encode("utf-8"))
        else:
            column += len(piece.encode("utf-8"))
        offset += length
    if comment_depth:
        raise EngineError("SYNTAX_ERROR", "This comment never closes.", "Close the comment before running again.", line=line, column=column + 1)
    tokens.append(Token("<end>", line, column))
    return tokens


class Parser:
    def __init__(self, source, runtime, *, sml=False, lexeme=LEXEME):
        self.runtime = runtime
        self.sml = sml
        self.tokens = tokenize(source, runtime, sml, lexeme)
        self.index = 0

    @property
    def current(self):
        return self.tokens[self.index]

    def take(self, text=None):
        token = self.current
        if text is not None and token.text != text:
            raise unsupported(token, f"Expected {text!r}, found {token.text!r}.")
        if token.text != "<end>":
            self.index += 1
        self.runtime.tick(token)
        return token

    def name(self):
        token = self.take()
        reserved = SML_RESERVED if self.sml else C_RESERVED
        if not re.fullmatch(r"[A-Za-z][A-Za-z_0-9]*", token.text) or token.text in reserved:
            raise unsupported(token, "Use a simple variable name beginning with a letter.")
        return token.text

    def expression(self, minimum=0, depth=0):
        if depth > self.runtime.limits.ast_depth:
            raise limit_error("Expression nesting limit reached.", self.current)
        token = self.take()
        if token.text == "(":
            left = self.expression(depth=depth + 1)
            self.take(")")
        elif token.text in (("~",) if self.sml else ("+", "-")):
            left = Expression(token, "unary", token.text, (self.expression(30, depth + 1),))
        elif token.text.isascii() and token.text.isdecimal():
            if len(token.text) > 10 or (len(token.text) > 1 and token.text.startswith("0")):
                raise unsupported(token, "Use decimal integers without leading zeros, within the signed 32-bit range.")
            left = Expression(token, "literal", int(token.text))
        elif re.fullmatch(r"[A-Za-z][A-Za-z_0-9]*", token.text) and token.text not in (SML_RESERVED if self.sml else C_RESERVED):
            left = Expression(token, "name", token.text)
        else:
            raise unsupported(token, "Expected an integer, variable, or parenthesized expression.")
        precedence = {"+": 10, "-": 10, "*": 20}
        while self.current.text in precedence and precedence[self.current.text] >= minimum:
            operator = self.take()
            right = self.expression(precedence[operator.text] + 1, depth + 1)
            left = Expression(operator, "binary", operator.text, (left, right))
            # Bound left-heavy trees as well as recursive parse depth.
            if self.size(left) > self.runtime.limits.ast_depth:
                raise limit_error("Expression nesting limit reached.", operator)
        return left

    @staticmethod
    def size(expression):
        pending = [(expression, 1)]
        maximum = 0
        while pending:
            node, depth = pending.pop()
            maximum = max(maximum, depth)
            pending.extend((child, depth + 1) for child in node.children)
        return maximum

    def parse(self):
        result = []
        wrapper = not self.sml and [t.text for t in self.tokens[:5]] == ["int", "main", "(", ")", "{"]
        if wrapper:
            for text in ["int", "main", "(", ")", "{"]:
                self.take(text)
        while self.current.text not in ("<end>", "}"):
            token = self.current
            if wrapper and token.text == "return":
                self.take("return")
                zero = self.take("0")
                self.take(";")
                result.append(Statement(token, None, Expression(zero, "literal", 0), False))
                if self.current.text != "}":
                    raise unsupported(self.current, "Only a final return 0 is supported in main.")
                break
            declaration = self.current.text == ("val" if self.sml else "int")
            if self.sml and not declaration:
                raise unsupported(token, "SML bindings start with val. Reassignment and functions aren't supported yet.")
            if declaration:
                self.take()
            name = self.name()
            self.take("=")
            expression = self.expression()
            result.append(Statement(token, name, expression, declaration))
            if self.current.text == ";":
                self.take(";")
            elif not self.sml or self.current.text not in ("val", "<end>"):
                raise unsupported(self.current, "Separate instructions with a semicolon.")
        if wrapper:
            self.take("}")
        self.take("<end>")
        return result


def evaluate(expression, runtime, *, sml):
    runtime.tick(expression.token)
    if expression.kind == "literal":
        value = expression.value
    elif expression.kind == "name":
        return runtime.read_name(expression.value, expression.token)
    else:
        a = evaluate(expression.children[0], runtime, sml=sml)["value"]
        if expression.kind == "unary":
            value = a if expression.value == "+" else -a
        else:
            b = evaluate(expression.children[1], runtime, sml=sml)["value"]
            value = a + b if expression.value == "+" else a - b if expression.value == "-" else a * b
    if not -(2**31) <= value < 2**31:
        raise EngineError("INTEGER_OVERFLOW", "This calculation exceeds the signed 32-bit integer range.",
                          "Use smaller values. CodeLens checks overflow instead of continuing with an invalid result.", expression.token)
    return runtime.scalar(value, expression.token)


def execute_scalars(source, limits=None, *, sml=False):
    runtime = Runtime(limits)
    recorder = TraceRecorder(runtime, source)
    try:
        recorder.record("initial")
        program = Parser(source, runtime, sml=sml).parse()
        for statement in program:
            checkpoint = runtime.checkpoint()
            try:
                runtime.tick(statement.token)
                if not sml and statement.name is not None:
                    exists = statement.name in runtime.environment
                    if statement.declaration and exists:
                        raise EngineError("DUPLICATE_NAME", f"Variable '{statement.name}' is already declared.", "Assign without int to change its value.", statement.token)
                    if not statement.declaration and not exists:
                        raise EngineError("UNDEFINED_NAME", f"Variable '{statement.name}' must be declared first.", "Start with int name = value;.", statement.token)
                value = evaluate(statement.expression, runtime, sml=sml)
                if statement.name is not None:
                    runtime.environment[statement.name] = value
                    runtime.changes.append({"kind": "write", "name": statement.name})
                recorder.record("statement", statement.token)
            except EngineError:
                runtime.restore(checkpoint)
                raise
        recorder.record("complete", terminal=True)
        return recorder.result("completed")
    except EngineError as error:
        diagnostic = error.diagnostic(source)
        runtime.changes.clear()
        recorder.record("error", diagnostic=diagnostic, terminal=True)
        return recorder.result("limit" if error.code == "EXECUTION_LIMIT" else "error", diagnostic)
