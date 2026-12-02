"""Second C memory gate: alias identity, typed indirection, errors and replay."""
from dataclasses import replace

import pytest

from engine.languages import execute
from engine.limits import Limits


def run(source, limits=None):
    return execute(source, "c", limits)


def target(name):
    return {"name": name, "offset": 0}


def test_scalar_address_aliases_and_writes_through_pointers():
    trace = run("int x = 3;\nint *p = &x;\nint *q = p;\n*p = 9;\nint y = *q;")
    assert trace["status"] == "completed"
    frames = trace["snapshots"]
    assert frames[2]["environment"]["p"] == {"kind": "pointer", "target": target("x"), "pointeeType": "int"}
    assert frames[2]["changes"] == [{"kind": "address", "name": "x"}, {"kind": "write", "name": "p"}]
    assert frames[3]["environment"]["q"] == frames[3]["environment"]["p"]
    assert frames[4]["environment"]["x"]["value"] == 9
    assert frames[4]["changes"] == [{"kind": "read", "name": "p"}, {"kind": "write", "name": "x", "through": "p"}]
    assert frames[5]["environment"]["y"]["value"] == 9
    assert frames[2]["environment"]["x"]["value"] == 3
    assert all(s["heap"] == {} for s in frames)


def test_reassignment_changes_target_not_old_storage():
    trace = run("int x = 1; int y = 2; int *p = &x; int *alias = p; p = &y; *p = 7; *alias = 8;")
    assert trace["status"] == "completed"
    state = trace["snapshots"][-1]["environment"]
    assert state["x"]["value"] == 8 and state["y"]["value"] == 7
    assert state["p"]["target"] == target("y")
    assert state["alias"]["target"] == target("x")


def test_pointer_to_array_cell_decay_arithmetic_and_negative_relative_index():
    trace = run("int a[3] = {4,8,12};\nint *p = a;\np = p + 1;\n*p = 10;\nint x = p[-1];\nint *q = &a[2];\nint distance = q - p;\np[1] = 20;")
    assert trace["status"] == "completed"
    frames = trace["snapshots"]
    assert frames[2]["environment"]["p"]["target"] == {"objectId": "o1", "index": 0}
    assert frames[3]["environment"]["p"]["target"] == {"objectId": "o1", "index": 1}
    assert frames[4]["heap"]["o1"]["items"][1]["value"] == 10
    assert {"kind": "write", "objectId": "o1", "index": 1, "through": "p"} in frames[4]["changes"]
    assert frames[5]["environment"]["x"]["value"] == 4
    assert frames[7]["environment"]["distance"]["value"] == 1
    assert frames[8]["heap"]["o1"]["items"][2]["value"] == 20
    assert frames[1]["heap"]["o1"]["items"][2]["value"] == 12


def test_pointer_to_pointer_and_arrays_of_pointers():
    trace = run("int x = 2; int y = 3; int *p = &x; int **pp = &p; *pp = &y; **pp = 8; int *links[3] = {&x, &y}; *links[0] = 9; int z = *links[1];")
    assert trace["status"] == "completed"
    state = trace["snapshots"][-1]
    assert state["environment"]["x"]["value"] == 9
    assert state["environment"]["y"]["value"] == state["environment"]["z"]["value"] == 8
    assert state["heap"]["o1"]["items"][2] == {"kind": "pointer", "target": None, "pointeeType": "int"}
    assert state["environment"]["pp"]["pointeeType"] == "int*"


def test_take_address_of_uninitialized_storage_then_initialize():
    trace = run("int x; int *p = &x; *p = 5; int y = x;")
    assert trace["status"] == "completed"
    assert trace["snapshots"][1]["environment"]["x"] == {"kind": "uninitialized"}
    assert trace["snapshots"][-1]["environment"]["y"]["value"] == 5


def test_one_past_pointers_can_be_formed_and_moved_back_but_not_dereferenced():
    trace = run("int a[2] = {1,2}; int *end = &a[2]; int *p = end - 1; int x = *p;")
    assert trace["status"] == "completed"
    assert trace["snapshots"][-1]["environment"]["x"]["value"] == 2
    assert run("int a[2] = {1,2}; int *p = a + 2; *p = 9;")["diagnostic"]["code"] == "INDEX_OUT_OF_RANGE"
    assert run("int x = 3; int *end = &x + 1; int y = *end;")["diagnostic"]["code"] == "INDEX_OUT_OF_RANGE"


def test_address_of_dereference_cancels_even_at_null_or_one_past():
    assert run("int *p = NULL; int *q = &*p;")["status"] == "completed"
    assert run("int a[2]; int *p = a + 2; int *q = &*p;")["status"] == "completed"


@pytest.mark.parametrize("tail,code", [
    ("int y = *p;", "NULL_POINTER"), ("*p = 5;", "NULL_POINTER"),
    ("p = p + 1;", "NULL_POINTER"),
])
def test_null_pointer_diagnostics(tail, code):
    trace = run("int x = 2; int *p = 0; " + tail)
    assert trace["diagnostic"]["code"] == code
    assert trace["snapshots"][-1]["environment"] == trace["snapshots"][-2]["environment"]
    assert trace["snapshots"][-1]["changes"] == []


@pytest.mark.parametrize("source,code", [
    ("int *p; int x = *p;", "UNINITIALIZED_READ"),
    ("int x; int *p = &x; int y = *p;", "UNINITIALIZED_READ"),
    ("int x = 1; int *p = x;", "TYPE_ERROR"),
    ("int x = 0; int *p = x;", "TYPE_ERROR"),
    ("int x = 2; int y = &x;", "TYPE_ERROR"),
    ("int x = 2; int *p = &x; int **q = p;", "TYPE_ERROR"),
    ("int *p = NULL; int **q = p;", "TYPE_ERROR"),
    ("int x = 2; int *p = &missing;", "UNDEFINED_NAME"),
    ("int x = 2; int *p = &5;", "TYPE_ERROR"),
    ("int x = 1; int y = 2; int *p = &x; int *q = &y; int n = p - q;", "INVALID_POINTER_ARITHMETIC"),
    ("int x = 1; int *p = &x; int n = p * 2;", "INVALID_POINTER_ARITHMETIC"),
    ("int a[2]; int *p = a - 1;", "INDEX_OUT_OF_RANGE"),
    ("int a[2]; int *p = &a;", "TYPE_ERROR"),
])
def test_type_address_and_pointer_errors_are_transactional(source, code):
    trace = run(source)
    assert trace["diagnostic"]["code"] == code
    assert trace["snapshots"][-1]["environment"] == trace["snapshots"][-2]["environment"]
    assert trace["snapshots"][-1]["heap"] == trace["snapshots"][-2]["heap"]


def test_limits_inside_indirection_and_snapshot_write():
    assert run("int " + "*" * 60 + "p;", replace(Limits(), ast_depth=50))["status"] == "limit"
    trace = run("int x = 1; int *p = &x; *p = 9;", replace(Limits(), snapshots=4))
    assert trace["status"] == "limit"
    assert trace["snapshots"][-1]["environment"]["x"]["value"] == 1


def test_api_pointer_trace_original_positions_and_request_isolation(client):
    response = client.post("/api/execute", json={"language": "c", "source": "int main() {\n int a[2] = {1,2};\n int *p = &a[1];\n *p = 9;\n return 0;\n}"})
    trace = response.json
    assert response.status_code == 200 and trace["status"] == "completed"
    assert trace["schemaVersion"] == 2
    assert [s["line"] for s in trace["snapshots"]] == [None, 2, 3, 4, 5, None]
    assert trace["snapshots"][3]["heap"]["o1"]["items"][1]["value"] == 9
    assert client.post("/api/execute", json={"source": "int *p = &a[1];", "language": "c"}).json["diagnostic"]["code"] == "UNDEFINED_NAME"


def test_array_decay_takes_base_address_without_reading_the_first_cell():
    trace = run("int a[2]; int *p = a; int *q = &a[1];")
    assert trace["status"] == "completed"
    assert trace["snapshots"][2]["changes"] == [{"kind": "address", "name": "a"}, {"kind": "write", "name": "p"}]
    assert trace["snapshots"][3]["changes"] == [{"kind": "address", "name": "a"}, {"kind": "address", "objectId": "o1", "index": 1}, {"kind": "write", "name": "q"}]
