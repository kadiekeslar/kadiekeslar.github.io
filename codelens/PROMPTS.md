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
