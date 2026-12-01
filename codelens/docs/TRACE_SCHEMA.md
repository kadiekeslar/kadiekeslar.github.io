# CodeLens stage one trace contract

The API and TypeScript types use `schemaVersion: 1`. This stage contains only initial, statement, error, and complete events; future control-flow events will be added together with their tests and frontend types.

## Requests and responses

`POST /api/execute` takes a JSON object with a string `source` field. Program outcomes return HTTP 200:

```json
{
  "schemaVersion": 1,
  "status": "completed",
  "snapshots": [
    {"step": 0, "event": "initial", "line": null, "column": null, "environment": {}, "heap": {}, "changes": [], "stdout": "", "diagnostic": null},
    {"step": 1, "event": "complete", "line": null, "column": null, "environment": {}, "heap": {}, "changes": [], "stdout": "", "diagnostic": null}
  ],
  "diagnostic": null
}
```

This response is for an empty source string. Supported expression statements now complete and all 85 expression/literal checks pass, including error locations. Name assignments now complete; index assignments still stop with `IMPLEMENTATION_REQUIRED`. Statement snapshots contain the environment and heap after each successful statement; name assignments append a write record with the variable name. Semicolon-separated statements can share a source line.

Status is `completed`, `error`, or `limit`. On failure, both the response and its terminal snapshot contain a diagnostic with `code`, `message`, `hint`, and nullable one-based `line`/`column`. The terminal state is the last successfully committed state. Parser errors may have no location; AST locations are converted from byte offsets to character columns.

Malformed JSON or a missing/non-string source gets HTTP 400; a body over 32 KiB gets 413. HTTP errors use `{"error":{"code":"...","message":"..."}}`, not a trace. Unexpected implementation/infrastructure failures get a sanitized 500 response. `GET /api/health` reports the current scaffold status. Source above the engine's 8 KiB limit produces a limit trace.

## Memory representation

Values are `{kind: "int", value: 3}`, `{kind: "bool", value: true}`, `{kind: "str", value: "hello"}`, `{kind: "none"}`, or `{kind: "ref", id: "o1"}`. Integer magnitudes are limited to JavaScript's exact 53-bit integer range in this stage. This intentionally narrows the original 256-bit plan; larger integers require a wire-format change.

`environment` maps names to values. `heap` maps IDs to `{kind: "list", items: [...]}`. References are stable within one run and IDs begin again at o1 for the next request. List entries can themselves be tagged references. Copying a snapshot deeply detaches its environment and heap from later mutation.

`changes` contains `{kind: "allocate", objectId}`, `{kind: "read" | "write", name}`, or `{kind: "read" | "write", objectId, index}`. Each event contains only changes since the preceding snapshot. Error snapshots have no committed changes. stdout is currently always empty because calls, including print, are unsupported.

The frontend owns shape positions, arrows, colors, and animation timing. No such details appear in the trace. Select any snapshot to restore an earlier view; do not ask the engine to execute backward.

## Statement atomicity and limits

The interpreter checkpoints runtime state before each statement. Evaluation or snapshot-limit failures restore that checkpoint, then produce an error snapshot. Work/time counters are not rolled back. Validation of the entire module happens before the first statement.

The recorder reserves room for a terminal event and a bounded diagnostic. Default limits cap 500 snapshots and approximately 2 MiB of snapshot data, including the reserved final state. HTTP envelope overhead is additional. Child-process isolation and an external timeout remain prerequisites for public hosting; this stage is local only.
