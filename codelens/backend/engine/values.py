"""Tagged values and list storage; no Python expression evaluation here."""

from copy import deepcopy
from time import monotonic

from .errors import EngineError, limit_error
from .limits import Limits


class Runtime:
    def __init__(self, limits=None):
        self.limits = limits or Limits()
        self.environment = {}
        self.heap = {}
        self.changes = []
        self.ticks = 0
        self.deadline = monotonic() + self.limits.seconds

    def tick(self, node=None):
        self.ticks += 1
        if self.ticks > self.limits.ticks or monotonic() > self.deadline:
            raise limit_error("Execution work or time limit reached.", node)

    def scalar(self, value, node=None):
        if value is None:
            return {"kind": "none"}
        kinds = {int: "int", bool: "bool", str: "str"}
        if type(value) not in kinds:
            raise EngineError("TYPE_ERROR", "Unsupported scalar type.", "Use an integer, boolean, string, or None.", node)
        if type(value) is int and value.bit_length() > self.limits.integer_bits:
            raise limit_error("Integer exceeds the bit limit.", node)
        if type(value) is str and len(value) > self.limits.string_chars:
            raise limit_error("String exceeds the character limit.", node)
        return {"kind": kinds[type(value)], "value": value}

    def allocate_list(self, items, node=None):
        if len(self.heap) >= self.limits.heap_objects or len(items) > self.limits.list_items:
            raise limit_error("Heap or list size limit reached.", node)
        object_id = f"o{len(self.heap) + 1}"
        self.heap[object_id] = {"kind": "list", "items": deepcopy(items)}
        self.changes.append({"kind": "allocate", "objectId": object_id})
        return {"kind": "ref", "id": object_id}

    def read_name(self, name, node=None):
        if name not in self.environment:
            display_name = name if len(name) <= 80 else name[:80] + "…"
            raise EngineError("UNDEFINED_NAME", f"Variable '{display_name}' is not defined.",
                              "Assign a value to this variable before reading it.", node)
        self.changes.append({"kind": "read", "name": name})
        return deepcopy(self.environment[name])

    def list_index(self, reference, index, node=None):
        if reference.get("kind") != "ref" or reference.get("id") not in self.heap:
            raise EngineError("TYPE_ERROR", "Indexing requires a list.", "Use an array variable before [index].", node)
        if index.get("kind") != "int":
            raise EngineError("TYPE_ERROR", "List indexes must be integers.", "Use an integer index, not a boolean or string.", node)
        items = self.heap[reference["id"]]["items"]
        position = index["value"]
        if not -len(items) <= position < len(items):
            raise EngineError("INDEX_OUT_OF_RANGE", f"Index {position} is outside a list of length {len(items)}.",
                              "Use an index within the list's bounds.", node)
        return items, position % len(items)

    def read_index(self, reference, index, node=None):
        items, position = self.list_index(reference, index, node)
        self.changes.append({"kind": "read", "objectId": reference["id"], "index": position})
        return deepcopy(items[position])

    def write_index(self, reference, index, value, node=None):
        items, position = self.list_index(reference, index, node)
        items[position] = deepcopy(value)
        self.changes.append({"kind": "write", "objectId": reference["id"], "index": position})

    def checkpoint(self):
        return deepcopy((self.environment, self.heap, self.changes))

    def restore(self, checkpoint):
        self.environment, self.heap, self.changes = checkpoint
