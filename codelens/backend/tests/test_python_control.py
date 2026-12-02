from engine.languages import execute
from engine.limits import Limits

def run(source):
    return execute(source, "python")

def test_insertion_sort():
    trace = run("""arr = [5, 2, 8, 1, 3]
for i in range(1, len(arr)):
    key = arr[i]
    j = i - 1
    while j >= 0 and arr[j] > key:
        arr[j + 1] = arr[j]
        j = j - 1
    arr[j + 1] = key
""")
    assert trace["status"] == "completed", trace["diagnostic"]
    end = trace["snapshots"][-1]
    assert [v["value"] for v in end["heap"][end["environment"]["arr"]["id"]]["items"]] == [1,2,3,5,8]

def test_loop_limit():
    trace = execute("while True: pass", "python", Limits(ticks=30))
    assert trace["status"] == "limit"

def test_no_host_calls_or_imports():
    for source in ["import os", "x = 1\nopen('secret')"]:
        trace = run(source)
        assert trace["status"] == "error"
        assert trace["snapshots"][-1]["environment"] == {}

def test_loop_break_continue():
    trace = run("""x = 0
for i in range(10):
    if i == 2:
        continue
    if i == 5:
        break
    x = x + i
""")
    assert trace["status"] == "completed"
    assert trace["snapshots"][-1]["environment"]["x"]["value"] == 8
