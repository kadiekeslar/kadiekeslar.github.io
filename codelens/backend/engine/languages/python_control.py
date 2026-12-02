"""Bounded control-flow interpreter. No host eval, imports or arbitrary calls."""
import ast
import operator
from ..errors import EngineError, limit_error
from ..limits import Limits
from ..values import Runtime
from ..snapshots import TraceRecorder
from ..parser import ALLOWED
from .. import expressions, statements

EXTRA = {ast.For, ast.While, ast.If, ast.Compare, ast.Eq, ast.NotEq, ast.Lt,
         ast.LtE, ast.Gt, ast.GtE, ast.BoolOp, ast.And, ast.Or, ast.Not,
         ast.Call, ast.Pass, ast.Break, ast.Continue}
OPS = {ast.Eq: operator.eq, ast.NotEq: operator.ne, ast.Lt: operator.lt,
       ast.LtE: operator.le, ast.Gt: operator.gt, ast.GtE: operator.ge}

class Break(Exception): pass
class Continue(Exception): pass

def fail(node, message):
    raise EngineError("UNSUPPORTED_SYNTAX", message,
                      "Use bounded loops, conditions, range, len and supported expressions.", node)

def validate(source, limits):
    tree = ast.parse(source)
    todo = [(tree, 0)]
    count = 0
    while todo:
        node, depth = todo.pop()
        count += 1
        if count > limits.ast_nodes or depth > limits.ast_depth:
            raise limit_error("AST size or nesting limit reached.", node)
        if type(node) not in ALLOWED | EXTRA:
            fail(node, type(node).__name__ + " is not supported yet.")
        if isinstance(node, ast.Name) and (node.id.startswith("__") or node.id in {"Node", "print"}):
            fail(node, "Reserved name.")
        if isinstance(node, ast.Assign) and (len(node.targets) != 1 or not isinstance(node.targets[0], (ast.Name, ast.Subscript))):
            fail(node, "Use a single assignment target.")
        if isinstance(node, ast.For) and not isinstance(node.target, ast.Name):
            fail(node, "Use a single loop variable.")
        if isinstance(node, ast.Call) and (not isinstance(node.func, ast.Name) or node.func.id not in {"range", "len"} or node.keywords):
            fail(node, "Only range and len calls are supported.")
        if isinstance(node, ast.Constant) and type(node.value) not in (int, bool, str, type(None)):
            fail(node, "Unsupported literal.")
        todo.extend((child, depth+1) for child in ast.iter_child_nodes(node))
    return tree

class Executor:
    def __init__(self, runtime, recorder):
        self.r = runtime
        self.rec = recorder

    def truth(self, v):
        if v["kind"] == "ref":
            return bool(self.r.heap[v["id"]]["items"])
        return bool(v.get("value"))

    def expr(self, node):
        self.r.tick(node)
        if isinstance(node, ast.Compare):
            a = self.expr(node.left)
            for op, child in zip(node.ops, node.comparators):
                b = self.expr(child)
                if a["kind"] == b["kind"] == "ref":
                    if not isinstance(op, (ast.Eq, ast.NotEq)):
                        fail(node, "Ordering list references is unsupported.")
                    # Python list equality is structural, not identity. Reject it
                    # rather than silently implementing different semantics.
                    fail(node, "List equality is not supported yet.")
                if "ref" in (a["kind"], b["kind"]):
                    fail(node, "Comparing lists is not supported yet.")
                try:
                    ok = OPS[type(op)](a.get("value"), b.get("value"))
                except TypeError:
                    raise EngineError("TYPE_ERROR", "Values cannot be ordered.", "Compare compatible values.", node) from None
                if not ok:
                    return self.r.scalar(False, node)
                a = b
            return self.r.scalar(True, node)
        if isinstance(node, ast.BoolOp):
            value = self.expr(node.values[0])
            for child in node.values[1:]:
                if self.truth(value) != isinstance(node.op, ast.And):
                    break
                value = self.expr(child)
            return value
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Not):
            return self.r.scalar(not self.truth(self.expr(node.operand)), node)
        if isinstance(node, ast.Call):
            if node.func.id == "len" and len(node.args) == 1:
                value = self.expr(node.args[0])
                if value["kind"] == "ref":
                    return self.r.scalar(len(self.r.heap[value["id"]]["items"]), node)
                if value["kind"] == "str":
                    return self.r.scalar(len(value["value"]), node)
            fail(node, "Use len(list) or range in a for loop.")
        if isinstance(node, ast.BinOp):
            # Reuse the learner's arithmetic rules with already evaluated values.
            left, right = self.expr(node.left), self.expr(node.right)
            if left["kind"] != "int" or right["kind"] != "int":
                raise EngineError("TYPE_ERROR", "Arithmetic requires integers", "Use integers.", node)
            ops = {ast.Add:operator.add, ast.Sub:operator.sub, ast.Mult:operator.mul,
                   ast.FloorDiv:operator.floordiv, ast.Mod:operator.mod}
            try:
                return self.r.scalar(ops[type(node.op)](left["value"], right["value"]), node)
            except ZeroDivisionError:
                raise EngineError("DIVISION_BY_ZERO", "Cannot divide by zero", "Use a nonzero divisor.", node) from None
        if isinstance(node, ast.List):
            return self.r.allocate_list([self.expr(x) for x in node.elts], node)
        if isinstance(node, ast.Subscript):
            return self.r.read_index(self.expr(node.value), self.expr(node.slice), node)
        if isinstance(node, ast.UnaryOp):
            value = self.expr(node.operand)
            if value["kind"] != "int":
                raise EngineError("TYPE_ERROR", "Unary arithmetic requires integers", "Use integers.", node)
            return self.r.scalar(-value["value"] if isinstance(node.op, ast.USub) else value["value"], node)
        return expressions.evaluate_node(node, self.r)

    def assign(self, target, value):
        if isinstance(target, ast.Name):
            self.r.environment[target.id] = value
            self.r.changes.append({"kind":"write","name":target.id})
        else:
            self.r.write_index(self.expr(target.value), self.expr(target.slice), value, target)

    def record(self, node, action):
        checkpoint = self.r.checkpoint()
        try:
            self.r.tick(node)
            result = action()
            self.rec.record("statement", node)
            return result
        except EngineError:
            self.r.restore(checkpoint)
            raise

    def block(self, nodes, in_loop=False):
        for n in nodes:
            if isinstance(n, ast.If):
                test = self.record(n, lambda: self.truth(self.expr(n.test)))
                self.block(n.body if test else n.orelse, in_loop)
            elif isinstance(n, ast.While):
                stopped = False
                while self.record(n, lambda: self.truth(self.expr(n.test))):
                    try: self.block(n.body, True)
                    except Continue: continue
                    except Break:
                        stopped = True
                        break
                if not stopped: self.block(n.orelse, in_loop)
            elif isinstance(n, ast.For):
                def iterable():
                    if isinstance(n.iter, ast.Call) and isinstance(n.iter.func, ast.Name) and n.iter.func.id == "range":
                        args = [self.expr(x) for x in n.iter.args]
                        if not 1 <= len(args) <= 3 or any(a["kind"] != "int" for a in args):
                            fail(n, "range expects one to three integers.")
                        try: return range(*(a["value"] for a in args))
                        except ValueError: fail(n, "range step cannot be zero.")
                    value = self.expr(n.iter)
                    if value["kind"] != "ref": fail(n, "Use a list or range.")
                    return self.r.heap[value["id"]]["items"]
                values = self.record(n, iterable)
                stopped = False
                for value in values:
                    self.record(n, lambda: self.assign(n.target, self.r.scalar(value,n) if isinstance(value,int) else value))
                    try: self.block(n.body, True)
                    except Continue: continue
                    except Break:
                        stopped = True
                        break
                if not stopped: self.block(n.orelse, in_loop)
            elif isinstance(n, ast.Break):
                if not in_loop: fail(n, "break requires a loop.")
                self.record(n, lambda: None)
                raise Break()
            elif isinstance(n, ast.Continue):
                if not in_loop: fail(n, "continue requires a loop.")
                self.record(n, lambda: None)
                raise Continue()
            elif isinstance(n, ast.Assign):
                self.record(n, lambda: self.assign(n.targets[0], self.expr(n.value)))
            elif isinstance(n, ast.Expr):
                self.record(n, lambda: self.expr(n.value))
            elif isinstance(n, ast.Pass):
                self.record(n, lambda: None)
            else: fail(n, "Unsupported statement.")

def execute_control(source, limits=None):
    r = Runtime(limits)
    rec = TraceRecorder(r, source)
    rec.record("initial")
    try:
        tree = validate(source, r.limits)
        Executor(r, rec).block(tree.body)
        rec.record("complete", terminal=True)
        return rec.result("completed")
    except EngineError as error:
        diagnostic = error.diagnostic(source)
        r.changes.clear()
        rec.record("error", diagnostic=diagnostic, terminal=True)
        return rec.result("limit" if error.code == "EXECUTION_LIMIT" else "error", diagnostic)
