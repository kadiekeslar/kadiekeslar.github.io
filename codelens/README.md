# CodeLens

[Live Website](https://kadiekeslar.github.io/codelens/)

## what codelens does

CodeLens is a code visualization tool that helps visual learners understand what is happening when their code runs. I wanted to create something that makes understanding code easier as AI becomes more common in programming. AI can help write code and handle the syntax, but it is still important for programmers to understand how their code actually works. CodeLens helps fill that gap by allowing users to visually follow their code step by step and understand the logic behind it rather than simply relying on AI to produce a working solution. 

## How to Use

Enter your code into the editor and click run. CodeLens automatically detects the programming language and generates a visualization. You can play, pause, restart, or move forward and backward through the steps to better understand what is happening.

## Features I am proud of

I am most proud of seeing the entire project come together and actually produce meaningful visualizations based on the code a user enters. I am also proud of getting multiple programming languages to work rather than limiting the tool to Python.

## Use of AI

I used [OpenAI Codex](https://openai.com/codex/) to help plan the project, build the frontend and backend, and create tests. I also used [ChatGPT](https://chatgpt.com/) to help me understand and modify the expression evaluation and assignment logic, debug issues, improve visualizations, and deploy the application.

I personally worked on portions of `expressions.py` and `statements.py` with AI assistance. More details are in my [prompt log](prompt_log.md) and [contribution record](docs/CONTRIBUTIONS.md).

CodeLens also uses the [OpenAI API](https://platform.openai.com/docs/overview) to generate visualizations for code that the built-in execution engines do not support.



## AI-Generated Documentation

### Running Locally

Requires Python 3.11+ and Node.js 24.15+.

Clone the repository:

```bash
git clone https://github.com/kadiekeslar/kadiekeslar.github.io.git
cd kadiekeslar.github.io/codelens
```

Start the backend:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -e '.[test]'
python -m flask --app app:create_app run --port 5001
```

In a separate terminal, start the frontend:

```bash
cd kadiekeslar.github.io/codelens/frontend
npm ci
npm run dev
```

Open `http://localhost:5173` in your browser.

### Handling Secrets

The OpenAI API key is stored as a server-side environment variable on Render and is not included in the repository.

To enable AI visualizations locally, set the following environment variable in the backend terminal before starting Flask:

```bash
export OPENAI_API_KEY="your-api-key"
```

The built-in execution engines can run without an API key.

AI-generated simulations are labeled separately from actual interpreter traces and may contain inaccuracies. The GitHub Pages frontend connects to the Render backend, which may need to wake up after inactivity.


### Four demo examples

#### Python — binary tree

```python
class Node:
    def __init__(self, value):
        self.value = value
        self.left = None
        self.right = None

root = Node(8)
root.left = Node(4)
root.right = Node(12)
root.left.left = Node(2)
root.left.right = Node(6)
root.right.left = Node(10)
root.right.right = Node(14)
```

#### C++ — vector

```cpp
#include <vector>

int main() {
    std::vector<int> v{10,20,30};
    v.push_back(40);
    v.pop_back();
    v[1] = 99;
}
```

#### Python — linked list

```python
class Node:
    def __init__(self, value):
        self.value = value
        self.next = None

head = Node(10)
head.next = Node(30)
new = Node(20)
new.next = head.next
head.next = new
```

#### Standard ML — recursive sum

```sml
fun sum [] = 0
  | sum (x::xs) = x + sum xs;

val result = sum [2,3,4];
```
