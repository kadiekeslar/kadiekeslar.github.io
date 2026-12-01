import ast

import pytest

from engine.errors import EngineError
from engine.limits import Limits
from engine.parser import parse_source


@pytest.mark.parametrize("source", ["", "# comment", "x = 1", "x = -2 + 3 * 4 // 2 % 3",
                                    "x = True", "x = None", "x = 'hello'", "a = [1, 2]\na[0] = a[-1]"])
def test_supported_forms_parse_without_evaluation(source):
    assert isinstance(parse_source(source), ast.Module)


@pytest.mark.parametrize("source", [
    "import os", "__import__('os')", "x = f()", "x = a.__class__", "x = 1.2", "x = {}",
    "x = 2 ** 100", "x = 3 / 2", "x += 1", "a = b = 1", "a, b = [1, 2]", "a = [x for x in y]",
    "while True: pass", "if False:\n import os", "for x in range(3): pass", "def f(): pass",
    "class Node: pass", "a.append(1)", "x = a[:2]", "print = 3", "x = f'{name}'", "x = (y := 1)",
])
def test_unsupported_forms_are_rejected(source):
    with pytest.raises(EngineError) as error:
        parse_source(source)
    assert error.value.code == "UNSUPPORTED_SYNTAX"
    assert error.value.diagnostic(source)["line"] is not None


def test_syntax_error_has_source_location():
    with pytest.raises(EngineError) as error:
        parse_source("x =\n")
    diagnostic = error.value.diagnostic("x =\n")
    assert diagnostic["code"] == "SYNTAX_ERROR"
    assert diagnostic["line"] == 1
    assert diagnostic["column"] >= 1


@pytest.mark.parametrize("source,limits", [
    ("é" * 10, Limits(source_bytes=10)),
    ("x = 1", Limits(ast_nodes=2)),
    ("x = [[1]]", Limits(ast_depth=2)),
    ("x = 256", Limits(integer_bits=8)),
    ("x = 'abc'", Limits(string_chars=2)),
    ("x = [1, 2]", Limits(list_items=1)),
])
def test_input_budgets(source, limits):
    with pytest.raises(EngineError) as error:
        parse_source(source, limits)
    assert error.value.code == "EXECUTION_LIMIT"


def test_invalid_unicode_is_a_learner_error():
    with pytest.raises(EngineError) as error:
        parse_source("x = '\ud800'")
    assert error.value.code == "SYNTAX_ERROR"
