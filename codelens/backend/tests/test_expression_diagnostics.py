"""Failures must retain source locations for the future editor highlighting."""

import pytest

from engine import execute
from engine.limits import Limits


@pytest.mark.parametrize("source,limits,code,line,column", [
    ("\nmissing", None, "UNDEFINED_NAME", 2, 1),
    ("\n1 + missing", None, "UNDEFINED_NAME", 2, 5),
    ("\n[1][3]", None, "INDEX_OUT_OF_RANGE", 2, 1),
    ("\n[][0]", None, "INDEX_OUT_OF_RANGE", 2, 1),
    ("\n1[0]", None, "TYPE_ERROR", 2, 1),
    ("\n[1][True]", None, "TYPE_ERROR", 2, 1),
    ("\n[1]['0']", None, "TYPE_ERROR", 2, 1),
    ("\n7 * 7", Limits(integer_bits=3), "EXECUTION_LIMIT", 2, 1),
    ("\n[]", Limits(heap_objects=0), "EXECUTION_LIMIT", 2, 1),
    ("\n1 // 0", None, "DIVISION_BY_ZERO", 2, 1),
    ("\n-[1]", None, "TYPE_ERROR", 2, 1),
])
def test_error_and_terminal_snapshot_identify_failing_expression(source, limits, code, line, column):
    result = execute(source, limits)
    diagnostic = result["diagnostic"]
    assert diagnostic["code"] == code
    assert result["status"] == ("limit" if code == "EXECUTION_LIMIT" else "error")
    assert diagnostic["message"] and diagnostic["hint"]
    assert (diagnostic["line"], diagnostic["column"]) == (line, column)
    terminal = result["snapshots"][-1]
    assert (terminal["line"], terminal["column"]) == (line, column)
    assert terminal["diagnostic"] == diagnostic
    assert terminal["environment"] == terminal["heap"] == {}
    assert terminal["changes"] == []
