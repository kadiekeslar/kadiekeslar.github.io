"""First C memory gate: actual fixed-size local storage, not Python list aliases."""
from dataclasses import replace

import pytest

from engine.languages import execute
from engine.limits import Limits


def run(source, limits=None):
    return execute(source, "c", limits)


def test_array_create_read_write_and_detached_snapshots():
    trace = run("int a[3] = {4, 8, 12};\nint x = a[1];\na[1] = x + 2;")
    assert trace["status"] == "completed"
    assert trace["schemaVersion"] == 2
    frames = trace["snapshots"]
    assert [s["line"] for s in frames] == [None, 1, 2, 3, None]
    assert frames[1]["heap"]["o1"] == {"kind": "array", "storage": "stack", "elementType": "int", "items": [{"kind": "int", "value": n} for n in [4, 8, 12]]}
    assert frames[2]["environment"]["x"]["value"] == 8
    assert {"kind": "read", "objectId": "o1", "index": 1} in frames[2]["changes"]
    assert {"kind": "write", "objectId": "o1", "index": 1} in frames[3]["changes"]
    assert frames[3]["heap"]["o1"]["items"][1]["value"] == 10
    assert frames[1]["heap"]["o1"]["items"][1]["value"] == 8
    assert frames[0]["environment"] == {}


def test_inferred_size_zero_fill_and_independent_arrays():
    trace = run("int a[] = {3, 5,}; int b[4] = {7}; b[1] = a[0];")
    assert trace["status"] == "completed"
    state = trace["snapshots"][-1]
    assert [v["value"] for v in state["heap"]["o1"]["items"]] == [3, 5]
    assert [v["value"] for v in state["heap"]["o2"]["items"]] == [7, 3, 0, 0]


@pytest.mark.parametrize("source,code", [
    ("int a[0];", "INVALID_ARRAY_SIZE"), ("int a[2] = {1,2,3};", "EXCESS_INITIALIZERS"),
    ("int a[2]; int n = a[0];", "UNINITIALIZED_READ"),
    ("int a[2] = {1,2}; a[-1] = 7;", "INDEX_OUT_OF_RANGE"),
    ("int a[2] = {1,2}; int n = a[2];", "INDEX_OUT_OF_RANGE"),
    ("int a[2] = {1,2}; int b[2] = {3,4}; a = b;", "TYPE_ERROR"),
    ("int a[2] = {1,2}; a[0] = missing;", "UNDEFINED_NAME"),
    ("int a[2] = {1,2}; a[0] = 2147483647 + 1;", "INTEGER_OVERFLOW"),
])
def test_array_errors_and_rollback(source, code):
    trace = run(source)
    assert trace["diagnostic"]["code"] == code
    assert trace["snapshots"][-1]["environment"] == trace["snapshots"][-2]["environment"]
    assert trace["snapshots"][-1]["heap"] == trace["snapshots"][-2]["heap"]
    assert trace["snapshots"][-1]["changes"] == []


def test_uninitialized_values_are_visible_but_not_readable():
    trace = run("int a[2]; a[0] = 7;")
    assert trace["status"] == "completed"
    assert trace["snapshots"][1]["heap"]["o1"]["items"] == [{"kind": "uninitialized"}] * 2
    assert trace["snapshots"][2]["heap"]["o1"]["items"] == [{"kind": "int", "value": 7}, {"kind": "uninitialized"}]


@pytest.mark.parametrize("source", ["int a[2][3];", "int a[1+2];", "int a[2] = {};", "int a[];", "int a[2] = {1,2}; while (1) {}"])
def test_future_or_invalid_array_grammar_rejected_before_execution(source):
    trace = run(source)
    assert trace["diagnostic"]["code"] == "UNSUPPORTED_SYNTAX"
    assert trace["snapshots"][-1]["environment"] == {}


def test_array_limits_and_transactional_snapshot_limit():
    for limits in [replace(Limits(), list_items=2), replace(Limits(), heap_objects=0), replace(Limits(), ticks=2), replace(Limits(), seconds=-1), replace(Limits(), source_bytes=4), replace(Limits(), ast_nodes=2)]:
        assert run("int a[3] = {1,2,3};", limits)["status"] == "limit"
    trace = run("int a[2] = {1,2}; a[0] = 9;", replace(Limits(), snapshots=3))
    assert trace["status"] == "limit"
    assert trace["snapshots"][-1]["heap"]["o1"]["items"][0]["value"] == 1
