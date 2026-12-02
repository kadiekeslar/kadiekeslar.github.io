import type { ExecutionTrace, Snapshot } from "../types/trace";
import type { Term } from "./concepts";
import { valueText } from "./valueText";

export interface StepExplanation { title: string; body: string; why: string; reads: string[]; terms: Term[]; code: string | null; error: boolean }

export function explainStep(source: string, trace: ExecutionTrace | null, index: number, labels: Record<string, string> = {}): StepExplanation {
  const snapshot = trace?.snapshots[index];
  const previous = trace?.snapshots[index - 1];
  const base: StepExplanation = { title: "Small steps. Big discoveries.", body: "Run your code. Then use Next to follow one instruction at a time.", why: "The pictures will show the values your program really creates.", reads: [], terms: ["variable", "list"], code: null, error: false };
  if (!snapshot) return base;
  if (snapshot.event === "initial") return { ...base, title: "A fresh start", body: "Nothing has run yet. Use Next to see the first instruction happen.", why: "Values will appear when the code creates them.", terms: ["variable", "snapshot"] };
  if (snapshot.event === "complete") return { ...base, title: "You reached the end!", body: "Your program finished. Go back to review any step.", why: "Go back to revisit a change, or edit the code and run again.", terms: ["snapshot"] };
  const result = { ...base, code: source.split("\n")[(snapshot.line ?? 1) - 1]?.trim() ?? null };
  if (snapshot.diagnostic) {
    const error = snapshot.diagnostic;
    const titles: Record<string, string> = { UNDEFINED_NAME: "This name has no value yet", INDEX_OUT_OF_RANGE: "This position is outside the list", DIVISION_BY_ZERO: "Zero cannot be the divisor", TYPE_ERROR: "These values don't work together", SYNTAX_ERROR: "The engine couldn't read this instruction", UNSUPPORTED_SYNTAX: "This instruction isn't supported yet", EXECUTION_LIMIT: "This run reached a limit" };
    let body = error.message;
    const bounds = error.message.match(/^Index (-?\d+) is outside a list of length (\d+)\.$/);
    if (bounds) {
      const length = Number(bounds[2]);
      body = length ? `This list has ${length} items, so its positions start at 0 and end at ${length - 1}. The code asked for position ${bounds[1]}, which is outside this list.` : "This list is empty, so it has no position you can read or replace.";
    }
    return { ...result, error: true, title: titles[error.code] ?? "Let's look at this instruction", body, why: `${error.hint} The last valid values are still here; the failed instruction changed nothing.`, terms: error.code === "INDEX_OUT_OF_RANGE" ? ["list", "position", "snapshot"] : ["variable", "snapshot"] };
  }
  result.reads = snapshot.changes.filter(c => c.kind === "read").slice(0, 4).map(change => {
    if ("name" in change) return `${change.name} = ${valueText(previous?.environment[change.name] ?? snapshot.environment[change.name], labels)}`;
    if ("index" in change) return `${labels[change.objectId] ?? "List"}[${change.index}] = ${valueText(previous?.heap[change.objectId]?.items[change.index] ?? snapshot.heap[change.objectId]?.items[change.index], labels)}`;
    return "";
  });
  const write = snapshot.changes.find(c => c.kind === "write");
  if (write && "name" in write) {
    const value = snapshot.environment[write.name];
    const old = previous?.environment[write.name];
    if (value.kind === "uninitialized") return { ...result, title: `Reserve storage for ${write.name}`, body: `${write.name} has storage, but no value has been assigned yet.`, why: "Taking its address is allowed. Reading it before assignment is an error.", terms: ["variable"] };
    if (value.kind === "pointer") {
      const targetText = (pointer: typeof value) => !pointer.target ? "no target (NULL)" : "name" in pointer.target ? pointer.target.offset ? `one past ${pointer.target.name}` : pointer.target.name : pointer.target.index === snapshot.heap[pointer.target.objectId].items.length ? `one past the end of ${labels[pointer.target.objectId] ?? "the array"}` : `${labels[pointer.target.objectId] ?? "the array"}[${pointer.target.index}]`;
      const shared = value.target ? Object.entries(snapshot.environment).filter(([name, item]) => name !== write.name && item.kind === "pointer" && JSON.stringify(item.target) === JSON.stringify(value.target)).map(([name]) => name) : [];
      const prefix = write.through ? `Writing through ${write.through}, ` : "";
      return { ...result, title: `Set ${write.name}'s target`, body: prefix + (old?.kind === "pointer" ? `${write.name} changes its target from ${targetText(old)} to ${targetText(value)}.` : value.target ? `${write.name} now points to ${targetText(value)}.${shared.length ? ` It shares that target with ${shared.join(", ")}.` : ""}` : `${write.name} is NULL: it has no target.`), why: "A pointer stores a simulated address. Reassigning the pointer changes its arrow; dereferencing accesses the target's stored value.", terms: ["reference", "variable"] };
    }
    if (value.kind === "ref" && snapshot.heap[value.id].kind === "array") {
      const array = snapshot.heap[value.id];
      const uninitialized = array.items.every(item => item.kind === "uninitialized");
      return { ...result, title: `Create array ${write.name}`, body: `${write.name} reserves ${array.items.length} numbered ${array.items.length === 1 ? "cell" : "cells"}.${uninitialized ? " No values have been assigned yet." : " Each cell holds its own stored value."}`, why: "C arrays have a fixed length. A pointer can refer to one particular cell without copying it.", terms: ["position", "reference"] };
    }
    if (value.kind === "ref") {
      const aliases = namesFor(snapshot, value.id).filter(n => n !== write.name);
      const allocated = snapshot.changes.some(c => c.kind === "allocate" && c.objectId === value.id);
      return { ...result, title: allocated ? `Create a list for ${write.name}` : `${write.name} now points to ${valueText(value, labels)}`,
        body: allocated ? `A new list holds ${snapshot.heap[value.id].items.length} ${snapshot.heap[value.id].items.length === 1 ? "item" : "items"}. The name ${write.name} refers to that list.` : aliases.length ? `${write.name} and ${aliases.join(", ")} now refer to the same list.` : `The name ${write.name} now refers to ${valueText(value, labels)}.`,
        why: allocated ? snapshot.heap[value.id].items.some(v => v.kind === "ref") ? "Some cells connect to other lists. Cells showing the same list name share its items, rather than holding separate copies." : "Each item has its own numbered cell. The first position is 0." : "Assigning a list reference shares that list; it doesn't make a new copy.", terms: ["list", "reference", "position"] };
    }
    if (trace?.language === "sml") return { ...result, title: `Bind ${write.name}`,
      body: old ? `A new binding of ${write.name} holds ${valueText(value, labels)}, shadowing the earlier value ${valueText(old, labels)}.` : `${write.name} now holds ${valueText(value, labels)}.`,
      why: "SML val bindings are immutable. Reusing a name makes a new binding; it does not mutate the old value.", terms: ["variable"] };
    return { ...result, title: old ? `Update ${write.name}` : `Give ${write.name} a value`,
      body: write.through ? `Writing through ${write.through} changes ${write.name} from ${valueText(old, labels)} to ${valueText(value, labels)}.` : old ? `${write.name} changes from ${valueText(old, labels)} to ${valueText(value, labels)}.` : `${write.name} now holds ${valueText(value, labels)}.`,
      why: snapshot.changes.some(c => c.kind === "read" && "index" in c) ? trace?.language === "c" ? "The array position identifies one stored cell." : "A list position selects one item. Negative positions count from the end: -1 selects the last item." : result.reads.length ? "The engine reads the values it needs first, then stores the result under this name." : "The assignment gives the value on the right to the name on the left.", terms: snapshot.changes.some(c => "index" in c) ? ["variable", "position"] : ["variable"] };
  }
  if (write && "index" in write) {
    const names = namesFor(snapshot, write.objectId);
    const old = previous?.heap[write.objectId]?.items[write.index];
    const value = snapshot.heap[write.objectId].items[write.index];
    if (snapshot.heap[write.objectId].kind === "array") return { ...result, title: `Change ${labels[write.objectId]}[${write.index}]`,
      body: `${write.through ? `Writing through ${write.through} changes` : "Change"} ${labels[write.objectId] ?? "the array"}[${write.index}] from ${valueText(old, labels)} to ${valueText(value, labels)}.`,
      why: "The pointer or index identifies this exact stored cell. Other cells and pointer targets stay in place.", terms: ["position", "reference"] };
    const incoming = Object.entries(snapshot.heap).flatMap(([id, object]) => object.items.flatMap((item, index) => item.kind === "ref" && item.id === write.objectId ? [`position ${index} in ${labels[id] ?? "another list"}`] : []));
    return { ...result, title: `Change position ${write.index} in ${labels[write.objectId] ?? "the list"}`,
      body: `Replace ${valueText(old, labels)} with ${valueText(value, labels)} in this cell.`,
      why: names.length > 1 ? `${names.join(" and ")} share this list, so they ${names.length === 2 ? "both" : "all"} see this same change. The connections stay in place.` : incoming.length ? `This list is also reached from ${incoming.slice(0, 2).join(" and ")}. Those connections share the same cells; no copy is made.` : "An index assignment changes one cell in the existing list. It doesn't replace the whole list.", terms: ["list", "position", "reference"] };
  }
  if (snapshot.changes.some(c => c.kind === "allocate")) return { ...result, title: "Build a list", body: "This expression creates list items without assigning a new variable name.", why: "List cells can hold values or connections to other lists.", terms: ["list", "reference"] };
  return { ...result, title: "Read an expression", body: "The engine evaluates this instruction without assigning a new name or changing a stored value.", why: "Reading a value does not change it. A standalone expression's result isn't stored in this trace.", terms: ["variable"] };
}

function namesFor(snapshot: Snapshot, id: string) {
  return Object.entries(snapshot.environment).filter(([, v]) => v.kind === "ref" && v.id === id).map(([name]) => name);
}
