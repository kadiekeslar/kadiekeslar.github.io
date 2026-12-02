"""Typed, simulated C local storage. Targets are names/cells, never host addresses."""
from copy import deepcopy
from dataclasses import dataclass

from ..errors import EngineError, limit_error
from ..values import Runtime


@dataclass(frozen=True)
class CType:
    depth: int = 0
    array: bool = False

    @property
    def text(self):
        return "int" + "*" * self.depth


class CMemory(Runtime):
    def __init__(self, limits=None):
        super().__init__(limits)
        self.types = {}

    def checkpoint(self):
        return super().checkpoint(), deepcopy(self.types)

    def restore(self, checkpoint):
        super().restore(checkpoint[0])
        self.types = checkpoint[1]

    def fail(self, code, message, node, hint="Check the pointer's target and the declared types."):
        raise EngineError(code, message, hint, node)

    def defined(self, name, node):
        if name not in self.types:
            self.fail("UNDEFINED_NAME", f"Variable '{name[:80]}' must be declared first.", node, "Declare it with int before using it.")
        return self.types[name]

    def target_type(self, target, node):
        if "name" in target:
            return self.defined(target["name"], node)
        obj = self.heap.get(target["objectId"])
        if not obj:
            self.fail("INVALID_POINTER", "This pointer has no valid storage target.", node)
        return CType(obj["elementType"].count("*"))

    def pointer(self, target, node):
        return {"kind": "pointer", "target": deepcopy(target), "pointeeType": self.target_type(target, node).text}

    def check_pointer(self, pointer, node, *, dereference=False):
        if pointer["kind"] != "pointer":
            self.fail("TYPE_ERROR", "This operation needs a pointer.", node)
        target = pointer["target"]
        if target is None:
            self.fail("NULL_POINTER", "This pointer is NULL, so it points to no object.", node, "Assign a valid address before dereferencing or indexing this pointer.")
        if "name" in target:
            self.defined(target["name"], node)
            index, length = target.get("offset", 0), 1
        else:
            obj = self.heap.get(target["objectId"])
            if obj is None:
                self.fail("INVALID_POINTER", "This pointer's storage is no longer valid.", node)
            index, length = target["index"], len(obj["items"])
        if not 0 <= index <= length or dereference and index == length:
            self.fail("INDEX_OUT_OF_RANGE", f"Position {index} is outside the readable storage (length {length}).", node,
                      "A pointer may reach one past the end, but that position cannot be read or written.")
        return target

    def move(self, pointer, distance, node):
        target = deepcopy(self.check_pointer(pointer, node))
        key = "offset" if "name" in target else "index"
        target[key] = target.get(key, 0) + distance
        result = {**pointer, "target": target}
        self.check_pointer(result, node)
        return result

    def read(self, target, node):
        self.check_pointer(self.pointer(target, node), node, dereference=True)
        if "name" in target:
            value = self.read_name(target["name"], node)
        else:
            value = deepcopy(self.heap[target["objectId"]]["items"][target["index"]])
            self.changes.append({"kind": "read", "objectId": target["objectId"], "index": target["index"]})
        if value["kind"] == "uninitialized":
            self.fail("UNINITIALIZED_READ", "This storage has not been given a value yet.", node, "Assign a value before reading it. Taking its address is allowed.")
        return value

    def address_event(self, target):
        # One-past pointers do not denote a readable cell; do not invent a read.
        if "name" in target:
            self.changes.append({"kind": "address", "name": target["name"]})
        elif target["index"] < len(self.heap[target["objectId"]]["items"]):
            self.changes.append({"kind": "address", "objectId": target["objectId"], "index": target["index"]})

    def convert(self, value, ctype, expression):
        if ctype.depth == 0:
            if value["kind"] != "int":
                self.fail("TYPE_ERROR", "An int variable or cell needs an integer, not a pointer.", expression.token)
            return value
        expected = "int" + "*" * (ctype.depth - 1)
        if expression.kind in ("literal", "null") and expression.value == 0:
            return {"kind": "pointer", "target": None, "pointeeType": expected}
        if value["kind"] != "pointer" or value["pointeeType"] != expected:
            self.fail("TYPE_ERROR", f"This assignment needs a pointer to {expected}.", expression.token)
        return value

    def integer(self, value, node):
        if value["kind"] != "int":
            self.fail("TYPE_ERROR", "This operation requires an integer.", node)
        return value["value"]

    def scalar_int(self, number, node):
        if not -(2**31) <= number < 2**31:
            self.fail("INTEGER_OVERFLOW", "This calculation exceeds the signed 32-bit integer range.", node, "Use smaller values; the failed instruction changed nothing.")
        return self.scalar(number, node)

    def lvalue(self, expression, *, address=False):
        self.tick(expression.token)
        if expression.kind == "name":
            ctype = self.defined(expression.value, expression.token)
            if ctype.array:
                self.fail("TYPE_ERROR", "An entire C array cannot be assigned or addressed as an int pointer.", expression.token,
                          "Use a cell such as a[0], or use a to point at its first cell. Pointers to whole arrays are not supported yet.")
            return {"name": expression.value, "offset": 0}
        if expression.kind == "unary" and expression.value == "*":
            pointer = self.evaluate(expression.children[0])
        elif expression.kind == "index":
            pointer = self.evaluate(expression.children[0])
            position = self.integer(self.evaluate(expression.children[1]), expression.token)
            pointer = self.move(pointer, position, expression.token)
        else:
            self.fail("TYPE_ERROR", "Only stored variables, cells, or dereferenced pointers have assignable addresses.", expression.token)
        return deepcopy(self.check_pointer(pointer, expression.token, dereference=not address))

    def evaluate(self, expression):
        self.tick(expression.token)
        if expression.kind in ("literal", "null"):
            return self.scalar_int(expression.value, expression.token)
        if expression.kind == "name":
            ctype = self.defined(expression.value, expression.token)
            if ctype.array:
                reference = self.environment[expression.value]
                target = {"objectId": reference["id"], "index": 0}
                self.changes.append({"kind": "address", "name": expression.value})
                return self.pointer(target, expression.token)
            return self.read({"name": expression.value, "offset": 0}, expression.token)
        if expression.kind == "index" or expression.kind == "unary" and expression.value == "*":
            return self.read(self.lvalue(expression), expression.token)
        if expression.kind == "unary":
            operand = expression.children[0]
            if expression.value == "&":
                # C &*p cancels indirection even for NULL/one-past pointers.
                if operand.kind == "unary" and operand.value == "*":
                    value = self.evaluate(operand.children[0])
                    if value["kind"] != "pointer":
                        self.fail("TYPE_ERROR", "Address-of dereference requires a pointer.", expression.token)
                    return value
                target = self.lvalue(operand, address=True)
                self.address_event(target)
                return self.pointer(target, expression.token)
            value = self.integer(self.evaluate(operand), expression.token)
            return self.scalar_int(value if expression.value == "+" else -value, expression.token)
        left = self.evaluate(expression.children[0])
        right = self.evaluate(expression.children[1])
        op = expression.value
        if left["kind"] == "pointer" or right["kind"] == "pointer":
            if op == "+" and left["kind"] == "int" and right["kind"] == "pointer":
                return self.move(right, left["value"], expression.token)
            if left["kind"] == "pointer" and right["kind"] == "int" and op in ("+", "-"):
                return self.move(left, right["value"] * (1 if op == "+" else -1), expression.token)
            if op == "-" and left["kind"] == right["kind"] == "pointer":
                a, b = self.check_pointer(left, expression.token), self.check_pointer(right, expression.token)
                if left["pointeeType"] == right["pointeeType"] and a.get("name") == b.get("name") and a.get("objectId") == b.get("objectId"):
                    return self.scalar_int(a.get("index", a.get("offset", 0)) - b.get("index", b.get("offset", 0)), expression.token)
            self.fail("INVALID_POINTER_ARITHMETIC", "These pointer operands cannot be combined this way.", expression.token,
                      "Add/subtract an integer within one storage object, or subtract two pointers into that same object.")
        a, b = self.integer(left, expression.token), self.integer(right, expression.token)
        return self.scalar_int(a + b if op == "+" else a - b if op == "-" else a * b, expression.token)

    def write(self, target, value, expression):
        ctype = self.target_type(target, expression.token)
        value = deepcopy(self.convert(value, ctype, expression))
        self.check_pointer(self.pointer(target, expression.token), expression.token, dereference=True)
        if "name" in target:
            self.environment[target["name"]] = value
            self.changes.append({"kind": "write", "name": target["name"]})
        else:
            self.heap[target["objectId"]]["items"][target["index"]] = value
            self.changes.append({"kind": "write", "objectId": target["objectId"], "index": target["index"]})

    def statement(self, statement):
        self.tick(statement.token)
        if statement.target is None:
            return
        if statement.depth is None:
            # Expressions have no side effects in this subset; choosing this
            # deterministic evaluation order never changes a valid C result.
            value = self.evaluate(statement.value)
            target = self.lvalue(statement.target)
            self.write(target, value, statement.value)
            base = statement.target
            indirect = base.kind != "name"
            while base.kind in ("unary", "index"):
                base = base.children[0]
            if indirect and base.kind == "name" and self.types[base.value].depth > 0 and not self.types[base.value].array:
                self.changes[-1]["through"] = base.value
            return
        name = statement.target.value
        if name in self.types:
            self.fail("DUPLICATE_NAME", f"Variable '{name[:80]}' is already declared.", statement.token, "Assign without int to change its value.")
        self.types[name] = CType(statement.depth, statement.array)
        self.environment[name] = {"kind": "uninitialized"}
        if statement.array:
            length = statement.length if statement.length is not None else len(statement.items)
            if length < 1:
                self.fail("INVALID_ARRAY_SIZE", "An array must have at least one cell.", statement.token)
            if length > self.limits.list_items or len(self.heap) >= self.limits.heap_objects:
                raise limit_error("Array item or storage object limit reached.", statement.token)
            if statement.items is not None and len(statement.items) > length:
                self.fail("EXCESS_INITIALIZERS", "This initializer has more values than the array has cells.", statement.token)
            object_id = f"o{len(self.heap) + 1}"
            self.heap[object_id] = {"kind": "array", "items": [{"kind": "uninitialized"} for _ in range(length)],
                                    "storage": "stack", "elementType": CType(statement.depth).text}
            self.environment[name] = {"kind": "ref", "id": object_id}
            self.changes.extend([{"kind": "allocate", "objectId": object_id}, {"kind": "write", "name": name}])
            if statement.items is not None:
                from .scalars import Expression
                for index in range(length):
                    self.tick(statement.token)
                    expression = statement.items[index] if index < len(statement.items) else Expression(statement.token, "literal", 0)
                    self.write({"objectId": object_id, "index": index}, self.evaluate(expression), expression)
            return
        if statement.value is not None:
            self.write({"name": name, "offset": 0}, self.evaluate(statement.value), statement.value)
        else:
            self.changes.append({"kind": "write", "name": name})
