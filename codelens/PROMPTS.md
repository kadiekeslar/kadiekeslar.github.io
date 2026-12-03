# promptlog

# og prompt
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


### Original request

> i added support for array index assignments in statements.py
>
> run all the remaining assignment tests and the full test suite
>
> make sure shared references, negative indexes, invalid indexes, write events, and snapshots all work correctly
>
> if everything passes enable all the completed tests by default
>
> update the prompt log with the additional help i received from chatgpt and commit the test updates
>
> once the backend is working i want to move on to building the actual frontend and interactive visualizations
>
> review the spec and make sure we have everything we need to connect the frontend to the execution engine
