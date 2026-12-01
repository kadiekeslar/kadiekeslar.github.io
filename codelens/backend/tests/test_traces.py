import json

import pytest

from engine import execute, expressions, statements
from engine.errors import EngineError
from engine.limits import Limits
from engine.snapshots import TraceRecorder
from engine.values import Runtime


def test_empty_program_completes_with_initial_and_terminal_snapshots():
    result = execute("# nothing to do")
    assert result["schemaVersion"] == 1
    assert result["status"] == "completed"
    assert [s["event"] for s in result["snapshots"]] == ["initial", "complete"]
    assert result["snapshots"][0]["environment"] == {}


@pytest.mark.parametrize("source", ["x = 1", "1 + 2"])
def test_implementation_required_errors_are_reported(source, monkeypatch):
    # Test error reporting without requiring learner functions to stay unfinished.
    def pending(node, runtime):
        raise EngineError("IMPLEMENTATION_REQUIRED", "Test placeholder", "Test only", node)
    monkeypatch.setattr(expressions, "evaluate_node", pending)
    monkeypatch.setattr(statements, "execute_assignment", pending)
    result = execute(source)
    assert result["status"] == "error"
    assert result["diagnostic"]["code"] == "IMPLEMENTATION_REQUIRED"
    assert result["diagnostic"]["line"] == 1
    assert result["snapshots"][-1]["environment"] == {}


def test_validate_whole_program_before_entering_learner_code(monkeypatch):
    def should_not_run(*args):
        pytest.fail("Validation must finish before execution")
    monkeypatch.setattr(statements, "execute_assignment", should_not_run)
    result = execute("x = 1\nimport os")
    assert result["diagnostic"]["code"] == "UNSUPPORTED_SYNTAX"
    assert result["diagnostic"]["line"] == 2


def test_snapshot_detaches_heap_values_and_changes():
    runtime = Runtime()
    reference = runtime.allocate_list([runtime.scalar(1)])
    runtime.environment["a"] = reference
    recorder = TraceRecorder(runtime, "")
    recorder.record("initial")
    runtime.write_index(reference, runtime.scalar(0), runtime.scalar(9))
    recorder.record("complete", terminal=True)
    assert recorder.snapshots[0]["heap"]["o1"]["items"][0]["value"] == 1
    assert recorder.snapshots[1]["heap"]["o1"]["items"][0]["value"] == 9
    assert recorder.snapshots[0]["changes"] == [{"kind": "allocate", "objectId": "o1"}]
    assert not runtime.changes
    json.dumps(recorder.result("completed"))


def test_orchestration_captures_lines_and_rolls_back_failed_statement(monkeypatch):
    # A test double exercises trace plumbing, not Python evaluation/assignment.
    def simulated_statement(node, runtime):
        runtime.environment["demo"] = runtime.scalar(node.lineno)
        runtime.allocate_list([runtime.scalar(1)])
        if node.lineno == 2:
            raise EngineError("TYPE_ERROR", "Simulated failure", "Test only", node)
    monkeypatch.setattr(statements, "execute_assignment", simulated_statement)
    result = execute("x = 1\ny = 2")
    assert [s["event"] for s in result["snapshots"]] == ["initial", "statement", "error"]
    assert [s["line"] for s in result["snapshots"]] == [None, 1, 2]
    assert result["snapshots"][-1]["environment"]["demo"]["value"] == 1
    assert len(result["snapshots"][-1]["heap"]) == 1
    assert result["snapshots"][-1]["changes"] == []


def test_snapshot_limit_keeps_terminal_error_and_last_committed_state(monkeypatch):
    def no_op(node, runtime):
        pass
    monkeypatch.setattr(statements, "execute_assignment", no_op)
    result = execute("x = 1\nx = 2\nx = 3", Limits(snapshots=3))
    assert result["status"] == "limit"
    assert len(result["snapshots"]) == 3
    assert result["snapshots"][-1]["event"] == "error"


def test_trace_size_limit_and_tick_limit(monkeypatch):
    def large_state(node, runtime):
        runtime.environment["demo"] = runtime.scalar("x" * 1000)
    monkeypatch.setattr(statements, "execute_assignment", large_state)
    result = execute("x = 1", Limits(trace_bytes=5000))
    assert result["status"] == "limit"
    assert result["snapshots"][-1]["environment"] == {}
    assert len(json.dumps(result).encode()) < 5000
    assert execute("x = 1", Limits(ticks=0))["status"] == "limit"


def test_expression_wrapper_always_charges_budget(monkeypatch):
    monkeypatch.setattr(expressions, "evaluate_node", lambda node, runtime: runtime.scalar(1))
    assert execute("1", Limits(ticks=1))["status"] == "limit"
    assert execute("1", Limits(ticks=2))["status"] == "completed"


def test_unicode_source_columns_are_character_based():
    # Validation fails on the later call before the earlier assignment can run.
    result = execute("é = 1; missing()")
    assert result["diagnostic"]["column"] == 8
