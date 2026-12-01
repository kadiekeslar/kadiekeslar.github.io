"""Acceptance targets, deliberately skipped until enabled; not passing behavior yet."""

import pytest

from engine import execute

pytestmark = pytest.mark.student


@pytest.mark.parametrize("source,expected", [
    ("x = 2", 2), ("x = 2\nx = x + 3 * 4", 14),
    ("x = -7 // 2", -4), ("x = 7 % 3", 1), ("x = +2 - 1", 1),
])
def test_integer_expression_and_assignment(source, expected):
    result = execute(source)
    assert result["status"] == "completed", result["diagnostic"]
    assert result["snapshots"][-1]["environment"]["x"] == {"kind": "int", "value": expected}


def test_reassignment_produces_distinct_line_snapshots():
    result = execute("x = 1\nx = 2")
    assert result["status"] == "completed", result["diagnostic"]
    steps = result["snapshots"]
    assert [s["line"] for s in steps] == [None, 1, 2, None]
    assert steps[1]["environment"]["x"]["value"] == 1
    assert steps[2]["environment"]["x"]["value"] == 2


def test_list_creation_alias_and_read():
    result = execute("a = [3, 4]\nb = a\nx = b[-1]")
    assert result["status"] == "completed", result["diagnostic"]
    state = result["snapshots"][-1]
    assert state["environment"]["a"] == state["environment"]["b"]
    assert len(state["heap"]) == 1
    assert state["environment"]["x"]["value"] == 4


def test_list_index_assignment_is_next_exercise():
    result = execute("a = [1]\nb = a\na[0] = 9")
    assert result["status"] == "completed", result["diagnostic"]
    first, final = result["snapshots"][1], result["snapshots"][-1]
    assert first["heap"]["o1"]["items"][0]["value"] == 1
    assert final["heap"]["o1"]["items"][0]["value"] == 9
    assert final["environment"]["a"] == final["environment"]["b"]


@pytest.mark.parametrize("source,code", [
    ("x = missing", "UNDEFINED_NAME"), ("x = True + 1", "TYPE_ERROR"),
    ("x = 'a' + 1", "TYPE_ERROR"), ("x = 1 // 0", "DIVISION_BY_ZERO"),
    ("x = 1 % 0", "DIVISION_BY_ZERO"), ("a = [1]\nx = a[2]", "INDEX_OUT_OF_RANGE"),
    ("x = 2\nx = x * x * x", "EXECUTION_LIMIT"),
])
def test_runtime_diagnostics(source, code):
    from engine.limits import Limits
    limits = Limits(integer_bits=2) if code == "EXECUTION_LIMIT" else None
    result = execute(source, limits)
    assert result["diagnostic"]["code"] == code
