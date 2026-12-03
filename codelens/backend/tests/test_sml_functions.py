from engine.languages import execute

def test_merge_sort():
    source = """fun split [] = ([], [])
  | split [x] = ([x], [])
  | split (x::y::rest) =
      let val (a, b) = split rest in (x::a, y::b) end;
fun merge ([], ys) = ys
  | merge (xs, []) = xs
  | merge (x::xs, y::ys) =
      if x < y then x :: merge(xs, y::ys)
      else y :: merge(x::xs, ys);
fun mergesort [] = []
  | mergesort [x] = [x]
  | mergesort xs =
      let val (a, b) = split xs
      in merge(mergesort a, mergesort b) end;
val result = mergesort [9,3,7,1,8,2,6,4,5];"""
    trace = execute(source, "sml")
    assert trace["status"] == "completed", trace["diagnostic"]
    end = trace["snapshots"][-1]
    assert [x["value"] for x in end["heap"][end["environment"]["result"]["id"]]["items"]] == list(range(1,10))


def test_recursive_sum_call_history():
    trace=execute("fun sum [] = 0 | sum (x::xs) = x + sum xs; val result = sum [2,3,4];", "sml")
    assert trace["status"]=="completed"
    calls=trace["calls"]
    assert [c["result"] for c in calls]==["9","7","4","0"]
    assert [c["parent"] for c in calls]==["","1","2","3"]
    assert all(c["enter"]<c["exit"] for c in calls)
    assert [c["exit"] for c in calls]==sorted((c["exit"] for c in calls),reverse=True)
    assert trace["snapshots"][-1]["environment"]["result"]["value"]==9
