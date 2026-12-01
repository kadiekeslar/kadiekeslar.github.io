"""Next learner exercise: mutate list entries through the existing runtime helper."""

import pytest

from engine import execute

pytestmark = pytest.mark.student


@pytest.mark.parametrize("index,expected", [("0", [9, 2]), ("-1", [1, 9])])
def test_index_assignment_updates_the_existing_heap_object(index, expected):
    result = execute("a = [1, 2]\na[" + index + "] = 9")
    assert result["status"] == "completed", result["diagnostic"]
    final = result["snapshots"][-1]
    assert final["environment"]["a"] == {"kind": "ref", "id": "o1"}
    assert len(final["heap"]) == 1
    assert [v["value"] for v in final["heap"]["o1"]["items"]] == expected


def test_aliases_and_old_snapshots_survive_index_mutation():
    result = execute("a = [1]\nb = a\na[0] = 9")
    assert result["status"] == "completed", result["diagnostic"]
    snapshots = result["snapshots"]
    assert [s["line"] for s in snapshots] == [None, 1, 2, 3, None]
    assert snapshots[1]["heap"]["o1"]["items"][0]["value"] == 1
    mutation = snapshots[3]
    assert mutation["heap"]["o1"]["items"][0]["value"] == 9
    assert mutation["environment"]["a"] == mutation["environment"]["b"]
    assert mutation["changes"] == [{"kind": "read", "name": "a"},
                                    {"kind": "write", "objectId": "o1", "index": 0}]


def test_rhs_is_evaluated_once_before_container_and_computed_index():
    result = execute("a = [2, 4]\ni = 1\na[i] = a[0] + 3")
    assert result["status"] == "completed", result["diagnostic"]
    mutation = result["snapshots"][3]
    assert mutation["heap"]["o1"]["items"][1]["value"] == 5
    assert mutation["changes"] == [
        {"kind": "read", "name": "a"}, {"kind": "read", "objectId": "o1", "index": 0},
        {"kind": "read", "name": "a"}, {"kind": "read", "name": "i"},
        {"kind": "write", "objectId": "o1", "index": 1},
    ]


@pytest.mark.parametrize("statement,code", [
    ("a[2] = 9", "INDEX_OUT_OF_RANGE"), ("a[-3] = 9", "INDEX_OUT_OF_RANGE"),
    ("a[True] = 9", "TYPE_ERROR"), ("a['0'] = 9", "TYPE_ERROR"), ("x[0] = 9", "TYPE_ERROR"),
])
def test_invalid_target_preserves_memory_and_has_source_location(statement, code):
    result = execute("a = [2, 4]\nx = 1\n" + statement)
    assert result["diagnostic"]["code"] == code
    assert (result["diagnostic"]["line"], result["diagnostic"]["column"]) == (3, 1)
    previous, terminal = result["snapshots"][2:]
    assert terminal["heap"] == previous["heap"]
    assert terminal["environment"] == previous["environment"]
    assert terminal["changes"] == []


def test_rhs_failure_happens_before_an_undefined_target_index():
    result = execute("a = [1]\na[missing] = 1 // 0")
    assert result["diagnostic"]["code"] == "DIVISION_BY_ZERO"
    assert result["snapshots"][-1]["heap"] == result["snapshots"][1]["heap"]


def test_failed_index_write_rolls_back_new_rhs_allocations():
    result = execute("a = [1]\na[5] = [9]")
    assert result["diagnostic"]["code"] == "INDEX_OUT_OF_RANGE"
    assert result["snapshots"][-1]["heap"] == result["snapshots"][1]["heap"]
    assert list(result["snapshots"][-1]["heap"]) == ["o1"]
