export type Value =
  | { kind: "int"; value: number }
  | { kind: "bool"; value: boolean }
  | { kind: "str"; value: string }
  | { kind: "none" }
  | { kind: "ref"; id: string };

export interface Diagnostic {
  code: string;
  message: string;
  hint: string;
  line: number | null;
  column: number | null;
}

export type Change =
  | { kind: "allocate"; objectId: string }
  | { kind: "read" | "write"; name: string }
  | { kind: "read" | "write"; objectId: string; index: number };

export interface Snapshot {
  step: number;
  event: "initial" | "statement" | "error" | "complete";
  line: number | null;
  column: number | null;
  environment: Record<string, Value>;
  heap: Record<string, { kind: "list"; items: Value[] }>;
  changes: Change[];
  stdout: string;
  diagnostic: Diagnostic | null;
}

export interface ExecutionTrace {
  language?: "python" | "c" | "cpp" | "sml";
  schemaVersion: 1;
  status: "completed" | "error" | "limit";
  snapshots: Snapshot[];
  diagnostic: Diagnostic | null;
}
