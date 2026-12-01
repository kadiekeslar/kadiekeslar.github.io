# CodeLens prompt history

Record substantive prompts, decisions, changes, and checks throughout the project. Do not record secrets. Update this log alongside milestone commits; Git records the precise commit containing each entry.

## Prompt 001 on December 1 2026

### Original request

> i want to build a project called codelens that helps visual learners understand how to code by actually showing them what is happening when their code runs
>
> i want users to be able to write and edit code and see it run through visuals like shapes, boxes, arrows, colors, and animations instead of just reading explanations
>
> eventually i want this to be useful for any level of computer science from basic programming to data structures, algorithms, computer systems, and parallel and sequential computing
>
> for now i want to focus on variables, arrays, and linked lists, but i want the code to be structured in a way that makes it easy to add more concepts later
>
> i want to use react for the frontend, svg for the visuals, and python and flask for the backend
>
> some features i want to include are
> - a code editor where users can write and change their own code
> - actual visuals that change based on what the code is doing
> - the ability to step forward and backward through the code
> - highlighting the line of code that is currently being executed
> - animations that show values and pointers changing
> - example programs that users can experiment with
> - the ability to visually see what goes wrong when there is a bug
> - helpful error messages when something goes wrong
>
> i want the backend to interpret a supported subset of python code using ast and return snapshots of what is happening during execution rather than just having hardcoded animations
>
> make sure the execution engine and visualization logic are separate so i can reuse them for other concepts later
>
> do not use exec() or eval() to run user submitted code and make sure there are limits to prevent infinite loops
>
> for the design i want the code editor on the left and a large interactive visualization on the right with execution controls underneath
>
> i have around 8 hours to work on this project so focus on getting the actual functionality working before spending too much time on the design
>
> i also need to write or meaningfully modify a substantial part of the code myself so i want to work on part of the execution engine and actually understand how it works
>
> dont build everything yet, start by creating a spec file that outlines the project, the architecture, the features, the file structure, and how we will test everything
>
> make sure we keep track of our prompts throughout the project, write tests as we go, commit changes regularly, and create a review file when we review the implementation
>
> i also need to have a readme, github actions for testing, and a deployed version of the app by the end of the project

### Outcome and decisions

- Created `outputs/SPEC.md`; implementation remains for subsequent milestones.
- Defined an AST subset, explicit heap identity, immutable snapshots, runtime budgets, API behavior, SVG playback, and tests.
- Reserved expression evaluation and simple assignment for the learner, together with meaningful tests and an explanation of the engine.
- Planned README, GitHub Actions, implementation review, regular commits, and deployment within the eight-hour budget.
- Proposed TypeScript and a single-origin Flask/React deployment; these are implementation choices to confirm as work proceeds.

### Verification and commit

Specification checked against the original request and read back for scope, architecture, learner ownership, testing, and completion criteria. No application tests are available at this planning stage. Initial milestone commit: `docs: define CodeLens scope and implementation plan` (see Git history).


## Prompt 002 on December 1 2026

### Original request

> you can put the project in here [**kadiekeslar.github.io**](https://github.com/kadiekeslar/kadiekeslar.github.io)

### Outcome and decisions

- Confirmed access to the public repository and inspected its existing portfolio and project folders.
- Selected `codelens/` for the project, preserving the portfolio and unrelated projects.
- Added `codelens/SPEC.md` and `codelens/PROMPTS.md`; no application implementation or hosting configuration is included.
- Updated the spec for a project subdirectory and repository-root GitHub Actions workflows.
- Clarified that GitHub Pages needs a separately hosted Flask backend; the proposed single-service deployment remains available.

### Verification and commit

Reviewed the repository tree and checked that the planned change adds only the two CodeLens documents. No application tests exist yet. Repository milestone commit: `docs: add CodeLens project specification and prompt history` (see Git history).


## Prompt 003 on December 1 2026

### Original request

> now lets start building the core of the project based on the spec
>
> start by setting up the frontend and backend file structure inside the codelens folder without changing anything else in my portfolio
>
> i want to focus on getting the execution engine working first before building the actual interface
>
> set up the flask backend, the ast parser, the execution trace structure, and the api endpoint that will eventually communicate with the frontend
>
> leave the expression evaluation and assignment logic for me to implement myself since i need to write a substantial part of the code
>
> walk me through how these parts work and give me guidance on what i need to implement without just giving me the entire solution
>
> for now focus on supporting basic variables, arithmetic, assignments, and simple arrays before moving on to more complicated things like linked lists
>
> make sure the execution engine records snapshots so we can eventually visualize how memory and variables change after each line of code
>
> start writing tests for the parts we implement and make sure we handle invalid code and unsupported syntax properly
>
> keep everything simple and avoid overengineering since i only have around 8 hours for this project
>
> update the prompt log and commit the changes once this stage is working
>
> dont move on to building the visual interface yet

### Outcome and decisions

- Added `backend/` with Flask factory/routes, AST parser/allowlist, bounded runtime values and list heap, detached snapshots, diagnostic handling, and per-statement rollback.
- Left `expressions.evaluate_node` and `statements.execute_assignment` as learner-owned placeholders. Nonempty accepted programs honestly return `IMPLEMENTATION_REQUIRED`; empty programs complete.
- Added default infrastructure tests and 15 explicitly opt-in learner acceptance targets. Test doubles check orchestration without providing an evaluator solution.
- Added `frontend/` types/client/configuration and empty future component directories. No React interface, SVG renderer, or frontend dev server was built.
- Added README, stage trace contract, engine walkthrough, examples, and implementation review; updated the spec's current status.
- Narrowed the initial integer cap to 53 bits to preserve exact numbers in JavaScript. Calls, control flow, append, and linked lists remain deferred.
- All changes are confined to `codelens/`; existing portfolio files and workflows are preserved. Public hosting isolation, GitHub Actions, and deployment remain future work.

### Verification and commit

- Backend default suite: 75 passed, 15 learner tests explicitly skipped.
- Enabled learner suite: 15 failed as expected at the intentionally unfinished functions; these are not counted as passing functionality.
- Frontend: `npm run typecheck` passed.
- Dependency check: `python -m pip check` passed.
- Real localhost Flask smoke: health endpoint, empty program, implementation-required response, syntax error, and unsupported import all returned the expected JSON outcomes. Development server stopped afterward.
- Diff review and whitespace checks performed before the milestone commit; see `docs/REVIEW.md`.
- Milestone commit: `feat: scaffold CodeLens backend and learner engine tasks` (see Git history).

## Prompt 004 on December 1 2026

### Original request

> now i want to start working on my part of the execution engine
>
> walk me through expressions.py and statements.py and explain what the existing code does in simple terms
>
> show me exactly where i need to write my own code and explain what each function should take in and return
>
> lets work through one function at a time starting with literals and variables, then assignments, arithmetic, and arrays
>
> give me hints and small examples so i can figure out the implementation myself and actually understand what im writing
>
> after i implement each part help me test it and explain any errors i get
>
> make sure we test that the execution snapshots correctly represent changes to variables and memory
>
> dont move on to the next part until the current part is working
>
> keep track of what i personally implement so i can explain it during my demo and write about it in my reflection
>
> update the prompt log as we go

### Teaching checkpoint and ownership

- Active exercise: literals inside `expressions.evaluate_node`. Variable reads follow only after this checkpoint works; assignment, arithmetic, and arrays remain later exercises.
- Explained the roles and inputs/outputs of the expression wrapper, expression dispatcher, and assignment function. Both engine files remain unchanged; the learner writes their own implementation.
- Added `tests/test_student_literals.py`: six direct literal cases and one real-interpreter snapshot check, explicitly opt-in through `--run-student`. Literal snapshots should have empty memory because no variable was assigned.
- Added `docs/CONTRIBUTIONS.md` to distinguish personal implementation, personal tests, assistant scaffolding, and assistance. No learner-written implementation is recorded yet.
- After the learner edits, inspect their actual diff, run the focused tests, explain failures, and record the outcome before advancing.

### Verification

- Default suite: 75 passed, 22 learner checks explicitly skipped.
- Enabled literal checkpoint: seven expected failures at `IMPLEMENTATION_REQUIRED` before any learner edits. These are acceptance targets, not completed functionality.
- Teaching checkpoint commit: `test: prepare learner literal checkpoint and contribution log` (see Git history).


## Prompt 005 on December 1 2026

### Original request

> try that

### Verification of learner work

- Checked GitHub and pulled learner commit `66678bbb7232c14daca9102034687bb22efa1211` ("code i wrote myself"). The learner modified expressions.py, including Constant, Name, BinOp, UnaryOp, List, and Subscript branches. Assignment is still the original placeholder.
- Stayed on the literal checkpoint: all seven focused checks passed, including unchanged memory and source-aligned snapshots. Broader branches remain pending their own focused verification.
- The default suite initially had one obsolete test failure because it required `1 + 2` to remain unimplemented. Changed that infrastructure test to inject a pending-function test double and verify error reporting independently of learner progress.
- Promoted the seven completed literal checks into default regression testing. Updated suite: 82 passed, 15 remaining learner checks explicitly skipped.
- Updated CONTRIBUTIONS.md with code provenance, verified scope, and assistance. No learner-owned engine code was changed by the assistant. No learner-authored reflection or personal tests have been recorded yet.
- Follow-up commit: `test: verify learner literals and record contribution` (see Git history).


## Prompt 006 on December 1 2026

### Original request

> now test the rest of my expression evaluation code including variable reads, arithmetic, unary operations, arrays, and array indexing
>
> make sure to test normal cases as well as undefined variables, division by zero, invalid types, and out of bounds indexes
>
> if anything fails explain why and show me where the issue is before changing my code
>
> also check that the snapshots and memory references are working correctly
>
> once all of the expression tests pass walk me through what i need to implement in statements.py
>
> update the prompt log and commit the changes

### Tests and findings

- Added test_expression_behavior.py, test_expression_diagnostics.py, and test_expression_memory.py. Tests use the real learner evaluator; assignment remains untouched.
- Covered variable reads, precedence, integer arithmetic, signed floor division/modulo, unary operations, mixed/nested/empty lists, negative/computed indexes, reference identity, undefined variables, division by zero, invalid operand/index types, bounds errors, and resource budgets.
- Verified seven memory checks: shared and nested references, no extra allocation on a reference read, line-aligned heap snapshots, snapshot detachment, deterministic IDs, request isolation, and rollback of partial allocations on failure. Alias setup and a test mutation use runtime helpers because real assignment is not implemented yet.
- Focused expression/literal results: 76 passed, 9 failed. All nine failures are missing source locations on helper-generated diagnostics and terminal error snapshots. Behavior and error codes pass; the complete expression checkpoint has not passed.
- Full default suite: 151 passed, 9 failed, 15 assignment-dependent learner targets skipped. The nine failures stay visible, without xfail or skip masking.
- Explained the issue before any engine edits: expressions.py omits node when calling read_name (line 22), scalar (lines 18, 71, 86, 89), allocate_list (line 98), and read_index (line 105). The node is needed for diagnostic line/column. Direct arithmetic EngineError calls already provide it.
- Left the learner's expressions.py and statements.py unchanged. Do not begin assignment guidance until the learner fixes the issue and expression tests pass. Updated contribution and review records with verified scope and outstanding failures.
- Commit: `test: expose expression diagnostic gaps and verify memory traces` (see Git history). This is a diagnostic checkpoint with nine known failing tests, not a completed engine milestone.


## Prompt 007 on December 1 2026

### Original request

> i fixed all seven runtime helper calls to include the ast node
>
> rerun all the expression tests and the full test suite to make sure everything passes
>
> if everything passes enable the completed expression tests by default and move on to statements.py
>
> show me what i need to implement for assignments and explain the runtime methods i need to use
>
> update the prompt log and commit the test updates

### Verification and next checkpoint

- Pulled learner commit `86591aeb84be99dedc831b11e3c47e795275d5fd` ("code i wrote myself"). Verified all seven runtime helper calls now include the AST node; no assistant edits were made to expressions.py or statements.py.
- Expression/literal suite: 85 passed, including all nine previously failing diagnostic and terminal-snapshot locations. Ran without --run-student, confirming all completed expression checks already run by default; no marker change was needed.
- Full suite before new exercises: 160 passed, 15 assignment-dependent targets skipped. No executed tests failed.
- Prepared name-assignment guidance in docs/ASSIGNMENT_CHECKPOINT.md, including inputs/outputs, the expression wrapper, environment writes, change events, references, and interpreter-owned snapshots/rollback. Left the learner's assignment function untouched; index assignment remains the later exercise.
- Added 12 opt-in checks in tests/test_student_assignments.py for name assignment values, read-before-write ordering, scalar independence, shared references, snapshot isolation, errors, and source locations. Enabled as a baseline, these 12 fail at the assignment placeholder as expected; they are not completed functionality.
- Full default suite after adding exercises: 160 passed, 27 explicitly skipped pending assignment targets (the previous 15 plus 12 new checks). Completed expression tests remain enabled.
- Updated README, current spec/trace status, contribution record, and review. Credited the learner's expression implementation and diagnostic fixes; assistant provided tests and guidance only.
- Commit: `test: verify expression fixes and prepare assignment checkpoint` (see Git history).


## Prompt 008 on December 1 2026

### Original request

> i implemented basic variable assignments in statements.py
>
> test name assignments including reassignment, arithmetic expressions, and variables that reference the same list
>
> make sure the write events and snapshots are correct
>
> if everything passes lets move on to array index assignments
>
> explain any issues before changing my code and update the prompt log

### Verification and next exercise

- Pulled learner commit `1426307f803c45102428f0e4a81b4d9609448916` ("code i wrote myself"). It evaluates the RHS once, stores the tagged result for a Name target, records a name write, and returns. The learner's engine files were not edited by the assistant.
- All 12 focused name-assignment tests passed. Confirmed scalar/list assignments, reassignment, arithmetic RHS reads before writes, scalar independence, shared list IDs, source-aligned snapshots, unchanged earlier values, and error rollback/location.
- Broader opt-in engine file: 14 passed; its sole index-write test failed at the deliberately pending target branch. Index assignment is not claimed as complete.
- Initial full suite had two stale API expectations requiring x = 1 to fail. Explained these test issues before making changes; updated API expectations for successful name assignment, retained meaningful request-isolation checks, and added an API write-event/snapshot regression.
- Enabled the 12 completed name checks and 14 completed broader engine checks by default. Only the pending index-write target retains its student marker in the older file.
- Added docs/INDEX_ASSIGNMENT_CHECKPOINT.md and 11 opt-in index-write checks. Baseline: 10 failed as expected, while the RHS-before-target failure-order check already passed because the learner evaluates the RHS first.
- Final default suite: 187 passed, 12 pending index-write targets skipped (11 new plus one older). No executed regression tests failed.
- Updated contribution, review, README, spec, and trace status. Name assignment is learner-authored and verified; the next task is an ast.Subscript branch that reuses the existing computed RHS and runtime.write_index. No implementation solution was inserted.
- Commit: `test: verify name assignments and prepare index writes` (see Git history).
