"""Real learner evaluator tests; assignment is deliberately not required."""

import pytest

from engine.errors import EngineError
from engine.expressions import evaluate_expression
from engine.limits import Limits
from engine.parser import parse_source
from engine.values import Runtime


def evaluate(source, runtime=None):
    runtime = runtime or Runtime()
    node = parse_source(source).body[0].value
    return evaluate_expression(node, runtime), runtime


@pytest.mark.parametrize("value", [0, 7, True, False, "hello", None])
def test_variable_reads_return_tagged_value_and_record_read(value):
    runtime = Runtime()
    runtime.environment["x"] = runtime.scalar(value)
    expected = runtime.checkpoint()
    result, _ = evaluate("x", runtime)
    assert result == runtime.scalar(value)
    assert runtime.environment == expected[0]
    assert runtime.heap == expected[1]
    assert runtime.changes == [{"kind": "read", "name": "x"}]
    assert runtime.ticks == 1
    # A returned scalar is detached from the environment entry.
    result["kind"] = "changed-by-test"
    assert runtime.environment == expected[0]


@pytest.mark.parametrize("source,expected", [
    ("2 + 3", 5), ("2 - 5", -3), ("4 * 3", 12), ("7 // 2", 3),
    ("-7 // 2", -4), ("7 // -2", -4), ("7 % 3", 1), ("-7 % 3", 2),
    ("7 % -3", -2), ("2 + 3 * 4", 14), ("(2 + 3) * 4", 20),
    ("9 - 3 - 2", 4), ("0 * 7", 0), ("9007199254740991 - 1", 9007199254740990),
])
def test_integer_arithmetic(source, expected):
    result, runtime = evaluate(source)
    assert result == {"kind": "int", "value": expected}
    assert runtime.environment == runtime.heap == {}


@pytest.mark.parametrize("source,expected", [("+7", 7), ("-7", -7), ("--7", 7),
                                           ("+-7", -7), ("-(2 + 3)", -5), ("-0", 0)])
def test_unary_arithmetic(source, expected):
    assert evaluate(source)[0] == {"kind": "int", "value": expected}


def test_arithmetic_can_read_variables_without_overwriting_them():
    runtime = Runtime()
    runtime.environment.update(x=runtime.scalar(4), y=runtime.scalar(3))
    before = runtime.checkpoint()
    assert evaluate("x * y + x", runtime)[0] == runtime.scalar(16)
    assert runtime.environment == before[0]
    assert runtime.changes == [{"kind": "read", "name": "x"},
                               {"kind": "read", "name": "y"},
                               {"kind": "read", "name": "x"}]


def test_list_literal_evaluates_elements_in_order():
    runtime = Runtime()
    runtime.environment["x"] = runtime.scalar(4)
    result, _ = evaluate("[x, 2 + 3, -1, True, 'hello', None]", runtime)
    assert result == {"kind": "ref", "id": "o1"}
    assert runtime.heap["o1"]["items"] == [runtime.scalar(v) for v in [4, 5, -1, True, "hello", None]]
    assert runtime.changes == [{"kind": "read", "name": "x"}, {"kind": "allocate", "objectId": "o1"}]


@pytest.mark.parametrize("source,expected", [("[3, 4][0]", 3), ("[3, 4][-1]", 4),
                                           ("[3, 4][-2]", 3), ("[3, 4][1 - 1]", 3),
                                           ("[[3], [4]][1][0]", 4)])
def test_indexing(source, expected):
    assert evaluate(source)[0] == {"kind": "int", "value": expected}


def test_empty_and_nested_lists_have_stable_distinct_heap_ids():
    reference, runtime = evaluate("[[], [1]]")
    assert reference == {"kind": "ref", "id": "o3"}
    assert runtime.heap == {
        "o1": {"kind": "list", "items": []},
        "o2": {"kind": "list", "items": [{"kind": "int", "value": 1}]},
        "o3": {"kind": "list", "items": [{"kind": "ref", "id": "o1"}, {"kind": "ref", "id": "o2"}]},
    }


@pytest.mark.parametrize("source,code", [
    ("missing", "UNDEFINED_NAME"), ("1 + missing", "UNDEFINED_NAME"),
    ("1 // 0", "DIVISION_BY_ZERO"), ("1 % 0", "DIVISION_BY_ZERO"),
    ("1 + True", "TYPE_ERROR"), ("False * 2", "TYPE_ERROR"),
    ("'a' + 'b'", "TYPE_ERROR"), ("None - 1", "TYPE_ERROR"), ("[] + 1", "TYPE_ERROR"),
    ("-True", "TYPE_ERROR"), ("+'a'", "TYPE_ERROR"), ("-[]", "TYPE_ERROR"), ("-None", "TYPE_ERROR"),
    ("[1][1]", "INDEX_OUT_OF_RANGE"), ("[1][-2]", "INDEX_OUT_OF_RANGE"),
    ("[][0]", "INDEX_OUT_OF_RANGE"), ("[1][True]", "TYPE_ERROR"),
    ("[1]['0']", "TYPE_ERROR"), ("[1][None]", "TYPE_ERROR"),
    ("1[0]", "TYPE_ERROR"), ("None[0]", "TYPE_ERROR"), ("[missing]", "UNDEFINED_NAME"),
])
def test_runtime_error_codes_and_helpful_messages(source, code):
    with pytest.raises(EngineError) as error:
        evaluate(source)
    assert error.value.code == code
    assert error.value.message
    assert error.value.hint


@pytest.mark.parametrize("source,limits", [
    ("7 * 7", Limits(integer_bits=3)), ("[]", Limits(heap_objects=0)),
    ("[1, 2]", Limits(list_items=1)), ("1 + 2", Limits(ticks=2)),
])
def test_runtime_budgets_still_apply_to_real_evaluation(source, limits):
    with pytest.raises(EngineError) as error:
        evaluate(source, Runtime(limits))
    assert error.value.code == "EXECUTION_LIMIT"
