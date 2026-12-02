# CodeLens project specification

Current direction, December 1, 2026: a minimal code-to-visuals workspace. This revision supersedes the earlier guided-learning/two-mode interface and the original eight-hour linked-list release plan. Current increment: the user requested richer language support, beginning with C arrays and pointers, tested before the next feature group.

## Purpose and scope

Help someone with no coding experience see what their own program does. Show code on the left and the largest practical interactive SVG canvas on the right. Inputs and real execution decide the display; users do not choose concepts, structures, examples, modes, or visualization types.

Current controls: Run, Play/Pause, Previous step, Next step, Restart, and a visible timeline. Keep only a short trace-derived explanation under the canvas. Small canvas zoom/focus aids and on-demand value inspection remain; remove lesson cards, example dropdowns, extra panels, marketing headings, and raw object IDs. Ask for a language only when detection is ambiguous. Editing cancels the old request and invalidates its trace.

### Implemented language checkpoint

| Language | Accepted now | Explicitly deferred |
| --- | --- | --- |
| Python | Existing learner-authored AST evaluator: scalar values, integer arithmetic, lists, nested/shared/cyclic lists, reads and name/index assignments | Calls, conditions/loops, functions/classes, linked lists, imports |
| C | Ints, local fixed/inferred-size 1D arrays, indexing, typed pointers with address-of/dereference/copy/reassignment/multiple indirection, arrays of pointers, bounded pointer arithmetic/difference, NULL, uninitialized storage; snippets or main wrapper | Structs/fields, malloc/free/lifetimes, linked lists, loops/conditionals, functions, casts, includes, division, I/O |
| C++ | Separate engine entry point, currently the same scalar `int` subset as C | Classes, objects, vectors, references, templates, libraries, containers |
| SML | Immutable integer `val` bindings, name reads, shadowing, `+ - *`, parentheses, `~` negation, optional semicolons between declarations, nested comments | Lists, sequences, recursion, pattern matching, closures/higher-order functions, trees, parallelism |

The new engines deliberately model checked signed 32-bit integers, not a complete compiler or a particular SML implementation. Overflow stops with a diagnostic and rolls back that instruction. Decimal literals must have no leading zeros except 0. The magnitude 2147483648 is not an accepted positive literal, so spell the minimum via `~2147483647 - 1` in SML or `-2147483647 - 1` in C/C++. ASCII variable names begin with a letter. Division is rejected in these engines rather than borrowing Python's different semantics. Python's existing exact-JavaScript-integer limits are unchanged.

Detection is conservative syntax-based routing, not a claim of general language recognition. `val x = ...` selects SML, distinctive `std::` syntax selects C++ (then unsupported features get an honest error), and plain Python assignments default to Python. C/C++ declarations ask between those languages; ambiguous semicolon snippets offer all candidates. An omitted API language preserves legacy Python behavior.

## Architecture and files

```text
Editable source -> Flask request validation -> language detection / ambiguity response
                                            -> selected bounded language engine
                                            -> common immutable execution trace v1
React playback <- validated JSON snapshots <- environment, heap, changes, diagnostic
       -> whole-run stable scene plan -> registered SVG renderers / transitions
       -> current-step explanation from actual writes, reads, prior state, and errors
```

- `backend/api/routes.py`: HTTP validation, optional language input, ambiguity response, health.
- `backend/engine/languages/__init__.py`: explicit language registry and detector.
- `backend/engine/languages/python.py`: delegates to the unchanged learner Python interpreter.
- `backend/engine/languages/c.py`, `cpp.py`, `sml.py`: separate entry points. C now has c_parser.py (lvalue/declaration/expression IR) and c_memory.py (typed symbolic storage and transactions). C++ keeps scalar policy; SML has immutable binding policy.
- `backend/engine/languages/scalars.py`: bounded tokenizer, hand-written expression/statement parser, small internal representation, scalar execution. No source-to-Python translation and no host-code execution.
- `backend/engine/{parser,interpreter,expressions,statements}.py`: original Python AST implementation.
- `backend/engine/{values,snapshots,limits,errors}.py`: shared tagged values, detached snapshots, budgets, safe diagnostics. No rendering/Flask dependencies.
- `frontend/src/api/`: request boundary and ambiguity handling; `types/`: common trace and runtime validation.
- `frontend/src/components/`: editable code gutter/highlight and minimal transport/timeline.
- `frontend/src/playback/`: selects recorded states without running code backward.
- `frontend/src/learning/explainStep.ts`: generic trace-derived narrative, with SML shadowing described as a new binding.
- `frontend/src/visualization/layout.ts`: plans positions, cell dimensions, routing lanes, and canvas size once per whole trace.
- `frontend/src/visualization/renderers/`: variable renderer, array renderer, object renderer registry.
- `backend/tests/`, `frontend/tests/`: semantic, contract, rendering, and UI regression checks; real shared API fixtures.
- `docs/`: trace contract, review, ownership and earlier learner walkthroughs; `PROMPTS.md`: assistance history.

Engine output must remain independent of SVG, colors, layout, timing, and Flask. Engine adapters accept source/limits and return the same schema. Version 1 preserves the existing Python/C++/SML contract. C now returns version 2 in the common envelope, adding array storage, symbolic pointer targets, uninitialized values, address events and indirect-write metadata; scope/lifetime metadata, richer objects, call stacks, and scheduler events need a coordinated schema extension before they are supported.

## Educational rendering rules

- Scalars are readable named boxes; lists are numbered cells. Show shared object identity with separate routed arrows, not duplicate objects.
- Reserve all variable/object positions from the entire run. Forward/backward playback and later allocation never move existing slots.
- Green means changed, blue means read, purple means reference, red means error. Visible state text supplements color; unrelated existing objects fade.
- Briefly show old and new values; draw new reference paths and fade departing paths. Reduced-motion preferences disable animations and departing ghosts.
- Route orthogonal arrows through reserved corridors and row gaps, avoiding other boxes/cells and shared segments in regression cases. Dense graphs may still have point crossings, distinguished with a light clearance stroke.
- The short step explanation uses actual committed events, values and diagnostics, not recognition of a bundled program. Errors retain the last valid state and highlight the failed line.
- Scrolling/zoom and Find this change help with large scenes without changing object positions. Show complete selected values only when requested.
- For reference-bearing Python lists, analyze actual snapshot edges and incoming degrees. Uniform scalar-plus-nullable-reference records may be presented as tree-shaped or linked references when acyclic and single-parent; these are layout hints, not semantic type claims. Shared/cyclic or mixed reference structures use an object graph. Ordinary scalar lists and precise C pointer targets retain the memory renderer. Recompute structural positions when topology changes.

## Expansion sequence after local feedback

1. C array gate passed, then pointer gate passed: actual typed local storage and exact-target arrows. Preserve the minimal interface. First memory checkpoint is testable locally.
2. Next C gates: bounded loops/conditionals with actual condition/iteration traces; structs/typed field targets; simulated malloc/free with allocation identity, lifetime checks and use-after-free/double-free diagnostics; then linked-list traversal/update using those actual objects. Do not fake linked-list recognition from array shape or variable names.
3. C++ gates: pointers/references with separate semantics, structs/basic classes, vectors with copy/reallocation/invalidation rules, new/delete lifetime checks, then linked lists/binary trees and bounded control flow. C++ currently remains scalar-only until these gates pass.
4. SML gates: immutable lists/tuples, cons/concatenation, scoped let, pattern matching, functions/closures and bounded recursion/call frames, then map/filter/reduce. Preserve immutable identity and captured bindings, not Python aliases or name mutation. These remain requested pending work.
5. Add verified node/tree/graph layouts and call stacks with memory fallback, then deterministic bounded scheduling events before parallel execution lanes/dependency graphs.

This broader vision exceeds an eight-hour project. Each addition needs language semantics, common-schema updates, rendering, tests, and a review rather than a new canned animation.

## Tests and completion gates

- Preserve every completed Python expression/assignment/parser/runtime/trace/API test by default. Do not modify the learner's expression and assignment implementations.
- For each added language: precedence, unary syntax, reads/writes, reassignment or shadowing, original source coordinates, comments, undefined names, overflow, unsupported syntax, no execution before full syntax validation, rollback, detached snapshots, and all work/size/time/depth/trace limits.
- Verify auto detection, ambiguous syntax, invalid language requests, Unicode/oversized input, independent requests, backward-compatible source-only Python requests, and sanitized failures.
- Generate fixtures through the actual Flask endpoint for every language. Both frontend and backend consume them; backend tests fail on drift.
- Frontend tests cover API validation, stale responses, editing, play/pause, timeline/backward restoration, friendly error location, language clarification, stable positions, nested/shared/cyclic arrays, fading, reference replacement, and collision checks.
- Run backend pytest, frontend tests/typecheck/production build, then live browser checks through Vite -> Flask. Review desktop and narrow layouts, real nested/aliased programs and every language entry point. Record observed limitations in REVIEW.md.
- Maintain README, prompt/ownership record, small reviewable commits, and the existing CodeLens GitHub Actions workflow.

## Safety and delivery

Local-only checkpoint. No submitted source reaches exec/eval, a compiler, shell, subprocess, imports, or arbitrary host functions. Unsupported grammar is rejected; supported arithmetic is explicitly interpreted. Existing limits cap source/request bytes, parse work/depth, ticks, cooperative time, values, heap/list sizes, snapshots and trace bytes. SML and C-family tokenization/parsing also consume budgets.

These cooperative budgets are not process isolation. Before any public deployment, implement a separate restricted worker with a hard external timeout, OS memory/CPU/process/output limits, no network/secrets/filesystem access, bounded concurrency/queueing and cancellation/cleanup. Test malicious, deeply nested and oversized inputs plus killed workers. Health currently reports publicExecutionReady false. Do not expose the development Flask server or claim a sandbox is already implemented.

Keep the local frontend/backend running for user review. A public backend host and deployed app remain required eventual deliverables; GitHub Pages alone cannot run Flask. Portfolio files stay unchanged. Learner-authored tests/reflection remain the learner's responsibility; assistance is recorded honestly in CONTRIBUTIONS.md and PROMPTS.md.


## C memory checkpoint details

C snippets are local function-body code, with a single persistent scope in this increment. Scalars live under unique declared names; arrays are stable storage objects tagged array/storage=stack, even though the shared wire field is named heap. An array binding uses a ref only to identify its storage. In expressions, array-to-pointer conversion yields the address of cell 0. Whole-array assignment and pointer-to-whole-array declarations are rejected.

A pointer value carries an int-based pointee type and a symbolic target: a variable name plus offset 0/1, or an object ID plus cell index. Zero/NULL conversion is limited to literal 0 or NULL. Pointer copies copy addresses; writes through a pointer update its target, never an independent copy. Explicit pointer-to-pointer types and arrays of pointers are checked. Pointer arithmetic stays in one object, permitting a one-past value but disallowing its dereference. No host address is read, fabricated, or executed.

Uninitialized storage is tagged and visible; taking its address is permitted, reading its value fails. Array initialization zero-fills remaining cells (including null pointers for pointer arrays). Every statement checkpoints type declarations as well as environment/objects/events, so failures cannot leave stale types, allocations or partial writes. Existing source/work/depth/heap/list/time/snapshot/byte limits apply.

Array binding arrows end at container boundaries. Pointer arrows end at exact cells or scalar/pointer variable cards; one-past positions are marked separately. Dedicated lanes and cell entry/exit gaps keep routes clear, and aliases enter distinct ports. Actual address events are distinguished from reading values. A write can identify the named pointer it was performed through, enabling precise plain-English explanations without parsing example source in React.

Current grammar omits structs, loops, allocation, multi-dimensional/variable-length arrays, casts, general constant-expression null conversion and multiple declarators. Before block scopes, functions or freeing/reuse are added, introduce explicit scoped binding/allocation lifetime identities rather than reusing these single-scope variable names as addresses. Native ABI/layout/padding and pointer byte arithmetic are not simulated.

## Structural visualization continuation

The first automatic structural renderer is implemented on main. It uses current snapshot relationships rather than source names. Dense graph routing, persistent animated positions, matrix recognition, native runtimes and secure deployment remain future work. Focused tests were added; local execution and browser verification have not yet been performed for this increment.
