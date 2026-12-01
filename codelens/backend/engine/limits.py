from dataclasses import dataclass


@dataclass(frozen=True)
class Limits:
    source_bytes: int = 8192
    ast_nodes: int = 2000
    ast_depth: int = 50
    ticks: int = 10000
    seconds: float = 2.0
    heap_objects: int = 200
    list_items: int = 200
    string_chars: int = 1000
    # All serialized integers must be exactly representable by a JS number.
    integer_bits: int = 53
    snapshots: int = 500
    trace_bytes: int = 2 * 1024 * 1024
