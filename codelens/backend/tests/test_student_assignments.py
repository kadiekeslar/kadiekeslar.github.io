"""Next learner checkpoint: name assignments only; index writes come later."""

import pytest

from engine import execute

pytestmark = pytest.mark.student


@pytest.mark.parametrize("source,expected", [
    ("x = 2", {"kind": "int", "value": 2}),
    ("x = True", {"kind": "bool", "value": True}),
    ("x = False", {"kind": "bool", "value": False}),
    ("x = 'hello'", {"kind": "str", "value": "hello"}),
    ("x = None", {"kind": "none"}),
    ("x = [3, 4]", {"kind": "ref", "id": "o1"}),
])
def test_name_assignment_stores_the_evaluated_tagged_value(source, expected):
    result = execute(source)
    assert result["status"] == "completed", result["diagnostic"]
    assert result["snapshots"][-1]["environment"] == {"x": expected}


def test_reassignment_records_each_write_without_changing_earlier_snapshots():
    result = execute("x = 1\nx = 2")
    assert result["status"] == "completed", result["diagnostic"]
    initial, first, second, complete = result["snapshots"]
    assert [s["line"] for s in result["snapshots"]] == [None, 1, 2, None]
    assert initial["environment"] == {}
    assert first["environment"]["x"]["value"] == 1
    assert second["environment"]["x"]["value"] == 2
    assert complete["environment"] == second["environment"]
    assert first["changes"] == second["changes"] == [{"kind": "write", "name": "x"}]
    assert complete["changes"] == []


def test_right_hand_side_reads_the_old_value_before_the_write():
    result = execute("x = 2\nx = x + 3")
    assert result["status"] == "completed", result["diagnostic"]
    second = result["snapshots"][2]
    assert second["environment"]["x"]["value"] == 5
    assert second["changes"] == [{"kind": "read", "name": "x"}, {"kind": "write", "name": "x"}]


def test_reassigning_one_scalar_does_not_reassign_another_name():
    result = execute("x = 1\ny = x\nx = 9")
    assert result["status"] == "completed", result["diagnostic"]
    final = result["snapshots"][-1]
    assert final["environment"]["x"]["value"] == 9
    assert final["environment"]["y"]["value"] == 1
    assert final["heap"] == {}


def test_assigning_a_list_reference_does_not_allocate_a_second_list():
    result = execute("a = [3, 4]\nb = a")
    assert result["status"] == "completed", result["diagnostic"]
    final = result["snapshots"][-1]
    assert final["environment"]["a"] == final["environment"]["b"] == {"kind": "ref", "id": "o1"}
    assert len(final["heap"]) == 1
    assert final["heap"]["o1"]["items"] == [{"kind": "int", "value": 3}, {"kind": "int", "value": 4}]
    assert result["snapshots"][2]["changes"] == [{"kind": "read", "name": "a"}, {"kind": "write", "name": "b"}]


@pytest.mark.parametrize("expression,code", [("missing", "UNDEFINED_NAME"), ("1 // 0", "DIVISION_BY_ZERO")])
def test_failed_assignment_preserves_previous_value_and_error_location(expression, code):
    result = execute("x = 2\nx = " + expression)
    assert result["diagnostic"]["code"] == code
    assert (result["diagnostic"]["line"], result["diagnostic"]["column"]) == (2, 5)
    assert result["snapshots"][-1]["environment"] == result["snapshots"][1]["environment"]
    assert result["snapshots"][-1]["changes"] == []
