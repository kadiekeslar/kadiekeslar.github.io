import json
from copy import deepcopy

from .errors import limit_error, location


class TraceRecorder:
    def __init__(self, runtime, source):
        self.runtime = runtime
        self.source = source
        self.snapshots = []
        self.bytes = 0

    def record(self, event, node=None, diagnostic=None, *, terminal=False):
        line, column = location(node, self.source)
        snapshot = {
            "step": len(self.snapshots), "event": event,
            "line": diagnostic["line"] if diagnostic else line,
            "column": diagnostic["column"] if diagnostic else column,
            "environment": deepcopy(self.runtime.environment),
            "heap": deepcopy(self.runtime.heap),
            "changes": deepcopy(self.runtime.changes),
            "stdout": "", "diagnostic": diagnostic,
        }
        size = len(json.dumps(snapshot, ensure_ascii=True, separators=(",", ":")).encode("utf-8"))
        # Reserve space for a final state and diagnostic, including a full heap copy.
        if not terminal and (
            len(self.snapshots) >= self.runtime.limits.snapshots - 1
            or self.bytes + 2 * size + 4096 > self.runtime.limits.trace_bytes
        ):
            raise limit_error("Trace snapshot or byte limit reached.", node)
        self.snapshots.append(snapshot)
        self.bytes += size
        self.runtime.changes.clear()

    def result(self, status, diagnostic=None):
        return {"schemaVersion": 1, "status": status,
                "snapshots": self.snapshots, "diagnostic": diagnostic}
