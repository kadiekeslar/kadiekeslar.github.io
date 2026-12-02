# Current integration checkpoint

The minimal editor/canvas interface uses the shared execution protocol for Python, C, C++ and SML. See ../SPEC.md for the current scope and REVIEW.md for measured checks. This note supersedes the historical first-frontend assumptions about example/mode selectors.

POST /api/execute accepts source and optional language (auto/python/c/cpp/sml). Omission preserves legacy Python. Ambiguity returns 409 with choices before any execution; explicit/auto traces add language metadata without changing schemaVersion 1. Invalid program syntax/runtime operations are still HTTP 200 diagnostic traces. Bad requests and infrastructure errors remain HTTP envelopes.

Python variables, arithmetic, list indexing/mutation, aliases, nested/cyclic references are preserved. C/C++ currently expose only scalar int declarations/reassignment; SML exposes only integer val bindings/shadowing. All use shared immutable snapshot/event validation and renderers. New language arrays, native addresses/stack frames, functions, pointers, classes, trees and parallel events are not implemented.

The frontend plans stable layout from the whole trace and derives its short explanation from actual state/events. No visualization selector or guessed structure classification. Backend/frontend fixture tests detect API drift for every language. Public worker isolation/hosting, richer concepts, and the learner's personal tests/reflection remain outstanding.
