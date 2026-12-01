import pytest

from engine.errors import EngineError
from engine.limits import Limits
from engine.values import Runtime


def test_scalar_tags_distinguish_booleans_from_integers():
    runtime = Runtime()
    assert runtime.scalar(1) == {"kind": "int", "value": 1}
    assert runtime.scalar(True) == {"kind": "bool", "value": True}
    assert runtime.scalar(None) == {"kind": "none"}


def test_aliases_share_heap_identity_and_support_negative_indexes():
    runtime = Runtime()
    reference = runtime.allocate_list([runtime.scalar(3), runtime.scalar(4)])
    runtime.environment.update(a=reference, b=dict(reference))
    runtime.write_index(reference, runtime.scalar(-1), runtime.scalar(9))
    assert runtime.environment["a"] == runtime.environment["b"] == {"kind": "ref", "id": "o1"}
    assert runtime.read_index(runtime.read_name("b"), runtime.scalar(1))["value"] == 9
    assert len(runtime.heap) == 1


@pytest.mark.parametrize("index,code", [(True, "TYPE_ERROR"), ("0", "TYPE_ERROR"), (1, "INDEX_OUT_OF_RANGE"), (-2, "INDEX_OUT_OF_RANGE")])
def test_invalid_indexes_do_not_mutate_lists(index, code):
    runtime = Runtime()
    reference = runtime.allocate_list([runtime.scalar(7)])
    before = runtime.checkpoint()
    with pytest.raises(EngineError) as error:
        runtime.write_index(reference, runtime.scalar(index), runtime.scalar(0))
    assert error.value.code == code
    assert runtime.checkpoint() == before


def test_empty_list_index_error_and_missing_variable():
    runtime = Runtime()
    reference = runtime.allocate_list([])
    with pytest.raises(EngineError, match="length 0"):
        runtime.read_index(reference, runtime.scalar(0))
    with pytest.raises(EngineError) as error:
        runtime.read_name("missing")
    assert error.value.code == "UNDEFINED_NAME"
    with pytest.raises(EngineError) as long_error:
        runtime.read_name("a" * 8000)
    assert len(long_error.value.message) < 150


def test_runtime_limits_before_allocation_or_value_commit():
    runtime = Runtime(Limits(heap_objects=1, list_items=1, integer_bits=8, string_chars=2))
    with pytest.raises(EngineError):
        runtime.allocate_list([runtime.scalar(1), runtime.scalar(2)])
    assert not runtime.heap
    runtime.allocate_list([])
    with pytest.raises(EngineError):
        runtime.allocate_list([])
    with pytest.raises(EngineError):
        runtime.scalar(256)
    with pytest.raises(EngineError):
        runtime.scalar("abc")


def test_tick_and_time_budgets():
    runtime = Runtime(Limits(ticks=1))
    runtime.tick()
    with pytest.raises(EngineError):
        runtime.tick()
    runtime = Runtime()
    runtime.deadline = 0
    with pytest.raises(EngineError):
        runtime.tick()


def test_default_integer_limit_is_exact_in_javascript():
    runtime = Runtime()
    assert runtime.scalar(2**53 - 1)["value"] == 2**53 - 1
    with pytest.raises(EngineError):
        runtime.scalar(2**53)


def test_heap_references_can_form_cycles_without_recursive_copying():
    runtime = Runtime()
    reference = runtime.allocate_list([runtime.scalar(None)])
    runtime.write_index(reference, runtime.scalar(0), reference)
    assert runtime.heap["o1"]["items"][0] == reference
    assert runtime.checkpoint()[1]["o1"]["items"][0] == reference
