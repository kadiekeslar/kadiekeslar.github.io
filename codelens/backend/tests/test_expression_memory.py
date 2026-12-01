"""Real expression traces and references, without implementing student assignment."""

from copy import deepcopy

import pytest

from engine import execute
from engine.expressions import evaluate_expression
from engine.parser import parse_source
from engine.snapshots import TraceRecorder
from engine.values import Runtime


def test_alias_reads_and_nested_list_references_keep_one_heap_object():
    runtime = Runtime()
    shared = runtime.allocate_list([runtime.scalar(7)])
    # Seed known memory for this test; this is not interpreter assignment support.
    runtime.environment.update(a=deepcopy(shared), b=deepcopy(shared))
    runtime.changes.clear()
    tree = parse_source("a\nb\n[a, b]")
    recorder = TraceRecorder(runtime, "a\nb\n[a, b]")
    recorder.record("initial")
    returned = []
    for statement in tree.body:
        returned.append(evaluate_expression(statement.value, runtime))
        recorder.record("statement", statement)
    assert returned[:2] == [shared, shared]
    assert len(runtime.heap) == 2
    assert runtime.heap["o2"]["items"] == [shared, shared]
    assert [s["line"] for s in recorder.snapshots] == [None, 1, 2, 3]
    assert recorder.snapshots[1]["changes"] == [{"kind": "read", "name": "a"}]
    assert recorder.snapshots[2]["changes"] == [{"kind": "read", "name": "b"}]
    assert "o2" not in recorder.snapshots[0]["heap"]
    # Mutate through a runtime helper to check snapshot detachment, not assignment.
    runtime.write_index(shared, runtime.scalar(0), runtime.scalar(9))
    assert runtime.read_index(runtime.read_name("b"), runtime.scalar(0))["value"] == 9
    for snapshot in recorder.snapshots:
        assert snapshot["heap"]["o1"]["items"][0]["value"] == 7


def test_index_reads_return_existing_references_without_allocating():
    runtime = Runtime()
    inner = runtime.allocate_list([runtime.scalar(3)])
    outer = runtime.allocate_list([inner])
    runtime.environment["a"] = outer
    runtime.changes.clear()
    node = parse_source("a[0]").body[0].value
    assert evaluate_expression(node, runtime) == inner
    assert len(runtime.heap) == 2
    assert runtime.changes == [{"kind": "read", "name": "a"},
                               {"kind": "read", "objectId": "o2", "index": 0}]


def test_real_expression_program_records_line_aligned_heap_snapshots():
    result = execute("[1 + 2]\n[4, 5][-1]\n2 * 3")
    assert result["status"] == "completed", result["diagnostic"]
    snapshots = result["snapshots"]
    assert [s["event"] for s in snapshots] == ["initial", "statement", "statement", "statement", "complete"]
    assert [s["line"] for s in snapshots] == [None, 1, 2, 3, None]
    assert snapshots[0]["heap"] == {}
    assert snapshots[1]["heap"] == {"o1": {"kind": "list", "items": [{"kind": "int", "value": 3}]}}
    assert list(snapshots[2]["heap"]) == ["o1", "o2"]
    assert snapshots[2]["changes"] == [{"kind": "allocate", "objectId": "o2"},
                                        {"kind": "read", "objectId": "o2", "index": 1}]
    assert snapshots[3]["changes"] == []
    assert all(s["environment"] == {} for s in snapshots)


def test_failed_expression_rolls_back_partial_allocations_and_keeps_previous_heap():
    result = execute("[7]\n[[8], 1 // 0]")
    assert result["status"] == "error"
    assert result["diagnostic"]["code"] == "DIVISION_BY_ZERO"
    assert result["diagnostic"]["line"] == 2
    assert result["diagnostic"]["column"] == 7
    first, failed = result["snapshots"][1:]
    assert failed["heap"] == first["heap"]
    assert list(failed["heap"]) == ["o1"]
    assert failed["changes"] == []
    assert failed["environment"] == {}


def test_object_ids_are_deterministic_and_requests_do_not_share_memory():
    first = execute("[1]")
    second = execute("[1]")
    assert first == second
    first["snapshots"][-1]["heap"]["o1"]["items"][0]["value"] = 9
    assert second["snapshots"][-1]["heap"]["o1"]["items"][0]["value"] == 1


@pytest.mark.parametrize("failing,code", [("[8][3]", "INDEX_OUT_OF_RANGE"),
                                        ("[[8], missing]", "UNDEFINED_NAME")])
def test_helper_errors_also_roll_back_new_heap_objects(failing, code):
    result = execute("[7]\n" + failing)
    assert result["diagnostic"]["code"] == code
    previous, terminal = result["snapshots"][1:]
    assert terminal["heap"] == previous["heap"]
    assert list(terminal["heap"]) == ["o1"]
    assert terminal["changes"] == []
