"""First learner checkpoint: literals only, without needing assignment support."""

import pytest

from engine import execute
from engine.expressions import evaluate_expression
from engine.parser import parse_source
from engine.values import Runtime

pytestmark = pytest.mark.student


@pytest.mark.parametrize("source,expected", [
    ("0", {"kind": "int", "value": 0}),
    ("7", {"kind": "int", "value": 7}),
    ("True", {"kind": "bool", "value": True}),
    ("False", {"kind": "bool", "value": False}),
    ("'hello'", {"kind": "str", "value": "hello"}),
    ("None", {"kind": "none"}),
])
def test_literal_returns_tagged_value_without_changing_memory(source, expected):
    node = parse_source(source).body[0].value
    runtime = Runtime()
    assert evaluate_expression(node, runtime) == expected
    assert runtime.environment == {}
    assert runtime.heap == {}
    assert runtime.changes == []
    assert runtime.ticks == 1


def test_literal_statements_record_source_lines_without_creating_variables():
    result = execute("7\n'hello'\nTrue\nNone")
    assert result["status"] == "completed", result["diagnostic"]
    snapshots = result["snapshots"]
    assert [s["event"] for s in snapshots] == [
        "initial", "statement", "statement", "statement", "statement", "complete",
    ]
    assert [s["line"] for s in snapshots] == [None, 1, 2, 3, 4, None]
    for snapshot in snapshots:
        assert snapshot["environment"] == {}
        assert snapshot["heap"] == {}
        assert snapshot["changes"] == []
