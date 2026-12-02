export type PointerTarget = { name: string; offset: number } | { objectId: string; index: number };

export type Value =
  | { kind: "int"; value: number }
  | { kind: "bool"; value: boolean }
  | { kind: "str"; value: string }
  | { kind: "none" }
  | { kind: "uninitialized" }
  | { kind: "pointer"; target: PointerTarget | null; pointeeType: string }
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
  | { kind: "read" | "write" | "address"; name: string; through?: string }
  | { kind: "read" | "write" | "address"; objectId: string; index: number; through?: string };

export interface Snapshot {
  step: number;
  event: "initial" | "statement" | "error" | "complete";
  line: number | null;
  column: number | null;
  environment: Record<string, Value>;
  heap: Record<string, { kind: "list"; items: Value[] } | { kind: "array"; items: Value[]; storage: "stack"; elementType: string }>;
  changes: Change[];
  stdout: string;
  diagnostic: Diagnostic | null;
}

export interface ExecutionTrace {
  language?: "python" | "c" | "cpp" | "sml";
  schemaVersion: 1 | 2;
  status: "completed" | "error" | "limit";
  snapshots: Snapshot[];
  diagnostic: Diagnostic | null;
}
