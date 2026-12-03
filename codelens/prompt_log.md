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



The following later development prompts are reconstructed summaries from project records, not verbatim recovered transcripts.

### building the frontend

> now that the backend is working lets start building the frontend
>
> i want the code editor on the left side and the visualization on the right side
>
> connect the frontend to the backend so that it actually uses the execution snapshots instead of hardcoded examples
>
> add the ability to run the code, go forward and backward, play and pause, restart, and move through the timeline
>
> make sure the highlighted line of code matches what is happening in the visualization
>
> test that changing a variable or an array actually changes what is being shown

### improving the visualizations

> i want the graphics to be more intuitive for someone who is just learning how to code
>
> make the arrays and variables bigger and easier to read
>
> use arrows to show relationships between objects and highlight values when they change
>
> make sure the arrows arent going over other boxes or making everything look cluttered
>
> keep objects in the same position when moving between steps so its easier to follow what is changing

### simplifying the interface

> i dont want all the extra options and panels on the screen
>
> i want it to look clean and simple with just the code on one side and the visualization on the other
>
> get rid of the dropdowns and different visualization modes
>
> the user should be able to enter whatever code they want and the program should figure out how to visualize it
>
> keep the explanations short and easy for a beginner to understand

### supporting more languages

> now i want to expand this beyond just python
>
> i want it to support c, c++ and sml too
>
> make the program automatically detect what language the user is writing so they dont have to select it themselves
>
> keep the different execution engines separate but make them work with the same frontend
>
> make sure adding the new languages doesnt break any of the python code that already works

### adding c pointers and arrays

> start expanding the c execution engine to support arrays and pointers
>
> i want to be able to see what a pointer is pointing to and how that changes throughout the program
>
> when two pointers reference the same value make sure they both point to the same object in the visualization
>
> show what happens when a value is changed through a pointer
>
> make sure going backwards restores both the previous values and the previous pointer locations

### testing pointer visualizations

> test different examples with pointers and arrays including multiple pointers pointing to the same value and pointers pointing to other pointers
>
> make sure the arrows point to the actual array element and not just the entire array
>
> test invalid pointers and out of bounds accesses too
>
> make sure the visualization doesnt get confusing when there are multiple arrows

### expanding data structure support

> i want the project to be useful for more advanced computer science classes too and not just basic variables and arrays
>
> start working towards linked lists, trees, graphs and recursive functions
>
> the program should recognize the structure of the data and automatically choose a visualization that makes sense
>
> a tree should actually look like a tree and a linked list should actually look like a linked list instead of everything just being shown as arrays

### reviewing the project

> review everything we have implemented so far and compare it to the original spec
>
> check that the frontend and backend are communicating correctly and that the different languages are working
>
> run the tests and look for anything that might break when a user enters different code
>
> make sure my original work in expressions.py and statements.py is preserved
>
> update the review file and keep track of what has been completed and what still needs work

## started using chatgpt - ran out of Codex credits

### continuing development

> i ran out of codex credits so i need to continue working on the project through chatgpt
>
> use my existing github repository and continue working on the code instead of starting over
>
> keep the design and functionality that i already have and dont overwrite the parts of the execution engine that i worked on myself

### supporting more complicated code

> i want users to be able to enter more complicated code and not be limited to a small set of supported syntax
>
> i want this to work for different algorithms and programming languages and be useful for actual computer science classes
>
> figure out how we can expand the visualizations without having to manually implement every possible programming concept

### integrating the openai api

> i want to use the openai api to help generate visualizations for code that the execution engine doesnt support
>
> the api should figure out what the code is doing and generate the appropriate steps and graphics
>
> make sure the api key isnt exposed in the frontend or pushed to github
>
> keep the existing execution engine working and distinguish actual execution from ai generated simulations

### improving trees and linked lists

> the visualizations need to actually look like the data structures they represent
>
> when i enter code for a binary tree i want it to show the root and children with connections between them
>
> when i enter code for a linked list i want to see the nodes connected in order and watch the pointers change as a node is inserted
>
> make the graphics easy to follow and get rid of unnecessary information

### improving recursive visualizations

> i want to be able to visualize recursive functions and divide and conquer algorithms
>
> show how the problem gets broken into smaller problems and how the results are returned and combined
>
> make sure the visualization follows the actual order that the function calls happen in
>
> dont show future function calls before they have actually been reached

### testing more advanced examples

> give some sophisticated code that isnt just leet code type of problems
>
> i want to see if the project can visualize code that would be useful in different areas of computer science and other subjects



## final deployment and review (reconstructed summaries of ChatGPT requests)

- preserve the four video examples while adding a general declarative SVG renderer for more insightful diagrams
- fix unsupported-syntax fallback errors and make AI failures visible
- replace the embedded Render page with the actual GitHub Pages frontend, keeping the free Render backend and server-side API key
- review the repository, remove only confirmed unused placeholders, preserve contribution evidence, and fix failing tests

ChatGPT made the related code and documentation changes. The generated simulations are not verified execution. The final review restored runtime diagnostics and language selection, and corrected the backend readiness check.


## Portfolio demo video — December 2, 2026

User: “can you add this project to my portfolio and add the video” (`codelens-final.mp4`). Preserve the app and the demonstrated behavior.

ChatGPT incorporated the original demo into the current CodeLens portfolio entry, preserving a concurrently added project entry and its GitHub Pages app link. Added a native video player, a poster extracted from the video, a direct Watch demo link, and a short contribution statement. The 79.32-second video was copied byte-for-byte without editing or transcoding. Only portfolio assets/markup and prompt/review documentation changed; no CodeLens application code changed.

### final visual and loading refinements (ChatGPT)

> is there anyway to make thsi look the way it does in the video
>
> and also on the first attempt make a note it is loading the backend and is waking up but results will be soon or soemthing liek that just so users dont think its just not wokring

ChatGPT compared the uploaded video with the linked-list renderer, reserved stable horizontal node positions across the trace, routed nonadjacent links above intervening nodes, added a regression test, and added backend startup/analysis status messages. AI-generated steps remain labeled as simulations.

### AI responsiveness (ChatGPT)

After testing two linked-list reversal examples, I observed long AI requests while built-in array execution worked. The Render logs showed an OpenAI connection failure; my API dashboard still showed available credit. I asked ChatGPT to reduce unnecessary AI output and add timeout feedback and a retry option. ChatGPT reduced the output budget, tightened the prompt, added a browser execution deadline and retry button, and added a regression test. This is not a guarantee of AI availability.
