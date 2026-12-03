"""Bounded SML expression evaluator for immutable lists and recursive functions.
No native execution, host imports, or evaluation of user text by Python.
"""
import re
from dataclasses import dataclass
from ..errors import EngineError, limit_error
from ..values import Runtime
from ..snapshots import TraceRecorder
from .scalars import tokenize

LEX = re.compile(r"[A-Za-z_][A-Za-z_0-9]*|[0-9]+|::|<=|>=|<>|[=;+*(),\[\]|~<>-]")
STOP = {"val","fun","let","in","end","if","then","else","true","false","div","mod"}
@dataclass
class Node:
    token: object
    kind: str
    value: object = None
    children: tuple = ()

def error(t,msg):
    return EngineError("UNSUPPORTED_SYNTAX",msg,"Use SML lists, tuples, val, fun, if, let and supported patterns.",t)

class Parser:
    def __init__(self,source,r):
        self.r=r
        self.ts=tokenize(source,r,True,LEX)
        self.i=0
    @property
    def t(self): return self.ts[self.i]
    def take(self,s=None):
        t=self.t
        if s is not None and t.text!=s: raise error(t,"Expected "+s+", found "+t.text+".")
        if t.text=="<end>": raise error(t,"Unexpected end of program.")
        self.i+=1
        self.r.tick(t)
        return t
    def eat(self,s):
        if self.t.text==s: self.take(); return True
        return False
    def name(self):
        t=self.take()
        if not re.fullmatch(r"[A-Za-z][A-Za-z_0-9]*",t.text) or t.text in STOP: raise error(t,"Expected a name.")
        return t.text
    def atom_start(self):
        t=self.t.text
        return t in ("(","[","true","false") or t.isdecimal() or (re.fullmatch(r"[A-Za-z_][A-Za-z_0-9]*",t) and t not in STOP)
    def expr(self,minp=0,depth=0,pattern=False):
        if depth>self.r.limits.ast_depth: raise limit_error("Expression nesting limit reached.",self.t)
        t=self.take()
        rec=lambda p=0: self.expr(p,depth+1,pattern)
        if t.text=="(":
            x=rec()
            if self.eat(","):
                xs=[x,rec()]
                while self.eat(","): xs.append(rec())
                x=Node(t,"tuple",children=tuple(xs))
            self.take(")")
        elif t.text=="[":
            xs=[]
            if self.t.text!="]":
                xs.append(rec())
                while self.eat(","): xs.append(rec())
            self.take("]")
            x=Node(t,"list",children=tuple(xs))
        elif t.text.isdecimal():
            if len(t.text)>10: raise limit_error("Integer literal too large.",t)
            x=Node(t,"int",int(t.text))
        elif t.text in ("true","false"): x=Node(t,"bool",t.text=="true")
        elif t.text=="~": x=Node(t,"neg",children=(rec(40),))
        elif t.text=="if" and not pattern:
            a=rec(); self.take("then"); b=rec(); self.take("else"); c=rec()
            x=Node(t,"if",children=(a,b,c))
        elif t.text=="let" and not pattern:
            ds=[]
            while self.t.text=="val":
                ds.append(self.decl(depth+1)); self.eat(";")
            self.take("in"); body=rec(); self.take("end")
            x=Node(t,"let",children=tuple(ds+[body]))
        elif re.fullmatch(r"[A-Za-z_][A-Za-z_0-9]*",t.text) and t.text not in STOP:
            x=Node(t,"name",t.text)
        else: raise error(t,"Unexpected expression token "+t.text+".")
        prec={"=":5,"<>":5,"<":5,">":5,"<=":5,">=":5,"::":10,"+":20,"-":20,"*":30,"div":30,"mod":30}
        while True:
            op=self.t.text
            if not pattern and self.atom_start() and minp<=50:
                x=Node(self.t,"call",children=(x,rec(51)))
            elif op in prec and prec[op]>=minp and (not pattern or op=="::"):
                tok=self.take()
                x=Node(tok,"bin",op,(x,rec(prec[op]+(0 if op=="::" else 1))))
            else: break
        return x
    def decl(self,depth=0):
        t=self.take()
        if t.text=="val":
            p=self.expr(depth=depth,pattern=True); self.take("=")
            return Node(t,"val",children=(p,self.expr(depth=depth)))
        if t.text!="fun": raise error(t,"Expected val or fun.")
        name=self.name(); clauses=[]
        while True:
            p=self.expr(depth=depth,pattern=True); self.take("=")
            clauses.append((p,self.expr(depth=depth)))
            if not self.eat("|"): break
            if self.name()!=name: raise error(self.t,"Function clauses must have the same name.")
        return Node(t,"fun",(name,clauses))
    def parse(self):
        ds=[]
        while self.t.text!="<end>":
            ds.append(self.decl()); self.eat(";")
        return ds

class Evaluator:
    def __init__(self,r,rec):
        self.r=r; self.rec=rec; self.functions={}; self.depth=0; self.calls=[]; self.stack=[]
    def tag(self,v,t):
        if type(v) in (list,tuple): return self.r.allocate_list([self.tag(x,t) for x in v],t)
        return self.r.scalar(v,t)
    def record(self,t,env):
        # Materialize a bounded view of currently visible immutable bindings.
        # Use fresh heap IDs within each snapshot, but reuse IDs for identical
        # immutable values across snapshots via the cache.
        self.r.environment={}
        for k,v in env.items():
            self.r.environment[k]=self.encode(v,t)
        self.rec.record("statement",t)
    def encode(self,v,t):
        if type(v) not in (list,tuple): return self.r.scalar(v,t)
        key=(type(v).__name__,repr(v))
        if key not in self.cache:
            self.cache[key]=self.r.allocate_list([self.encode(x,t) for x in v],t)
        return self.cache[key]
    cache=None
    def match(self,p,v,out):
        self.r.tick(p.token)
        if p.kind=="name":
            if p.value=="_": return True
            if p.value in out: return out[p.value]==v
            out[p.value]=v; return True
        if p.kind in ("int","bool"): return type(v)==type(p.value) and v==p.value
        if p.kind in ("list","tuple"):
            return type(v)==(list if p.kind=="list" else tuple) and len(v)==len(p.children) and all(self.match(a,b,out) for a,b in zip(p.children,v))
        if p.kind=="bin" and p.value=="::":
            return type(v)==list and bool(v) and self.match(p.children[0],v[0],out) and self.match(p.children[1],v[1:],out)
        raise error(p.token,"Unsupported pattern.")
    def binding(self,d,env):
        p,e=d.children; v=self.eval(e,env); out={}
        if not self.match(p,v,out): raise error(d.token,"Value does not match binding pattern.")
        env.update(out)
        self.record(d.token,env)
    def eval(self,n,env):
        self.r.tick(n.token)
        k=n.kind
        if k in ("int","bool"): return n.value
        if k=="name":
            if n.value not in env: raise EngineError("UNDEFINED_NAME","Unknown name "+n.value,"Define it before use.",n.token)
            return env[n.value]
        if k in ("list","tuple"):
            v=[self.eval(x,env) for x in n.children]
            if len(v)>self.r.limits.list_items: raise limit_error("List too long.",n.token)
            return v if k=="list" else tuple(v)
        if k=="neg":
            a=self.eval(n.children[0],env)
            if type(a)!=int: raise error(n.token,"Negation requires an integer.")
            return -a
        if k=="if":
            c=self.eval(n.children[0],env)
            if type(c)!=bool: raise error(n.token,"Condition must be boolean.")
            return self.eval(n.children[1 if c else 2],env)
        if k=="let":
            local=dict(env)
            for d in n.children[:-1]: self.binding(d,local)
            return self.eval(n.children[-1],local)
        if k=="call":
            f,arg=n.children
            if f.kind!="name" or f.value not in self.functions: raise error(n.token,"Only declared functions can be called.")
            v=self.eval(arg,env)
            if self.depth>=40: raise limit_error("Recursion depth limit reached.",n.token)
            clauses,closure=self.functions[f.value]
            for p,body in clauses:
                out={}
                if self.match(p,v,out):
                    local=dict(closure); local.update(out); self.depth+=1
                    try:
                        call={"id":str(len(self.calls)+1),"parent":self.stack[-1] if self.stack else "",
                              "label":f.value+" "+repr(v)[:160],"result":"","side":"child",
                              "enter":len(self.rec.snapshots),"exit":-1}
                        if len(self.calls)<200:
                            self.calls.append(call)
                        self.stack.append(call["id"])
                        try:
                            self.record(body.token,local)
                            result=self.eval(body,local)
                            call["result"]=repr(result)[:160]
                            call["exit"]=len(self.rec.snapshots)
                            self.record(body.token,local)
                            return result
                        finally:
                            self.stack.pop()
                    finally: self.depth-=1
            raise error(n.token,"No function pattern matched.")
        if k=="bin":
            a,b=(self.eval(x,env) for x in n.children)
            op=n.value
            if op=="::":
                if type(b)!=list: raise error(n.token,"Right side of :: must be a list.")
                if len(b)>=self.r.limits.list_items: raise limit_error("List too long.",n.token)
                return [a]+b
            if op in ("=","<>"): return (a==b) if op=="=" else (a!=b)
            if type(a)!=int or type(b)!=int: raise error(n.token,"Operator requires integers.")
            if op=="<": return a<b
            if op==">": return a>b
            if op=="<=": return a<=b
            if op==">=": return a>=b
            if op in ("div","mod") and b==0: raise EngineError("DIVISION_BY_ZERO","Cannot divide by zero.","Use a nonzero divisor.",n.token)
            v={"+":lambda:a+b,"-":lambda:a-b,"*":lambda:a*b,"div":lambda:a//b,"mod":lambda:a%b}[op]()
            if not -(2**31)<=v<2**31: raise limit_error("Integer range exceeded.",n.token)
            return v
        raise error(n.token,"Unsupported expression.")
    def run(self,ds):
        self.cache={}; env={}
        for d in ds:
            if d.kind=="fun":
                name,clauses=d.value
                self.functions[name]=(clauses,dict(env))
                self.record(d.token,env)
            else: self.binding(d,env)

def execute(source,limits=None):
    r=Runtime(limits); rec=TraceRecorder(r,source)
    try:
        rec.record("initial")
        ds=Parser(source,r).parse()
        evaluator=Evaluator(r,rec)
        evaluator.run(ds)
        rec.record("complete",terminal=True)
        result=rec.result("completed")
        if evaluator.calls and len(evaluator.calls)<200:
            result["calls"]=evaluator.calls
        return result
    except (EngineError,RecursionError) as e:
        if isinstance(e,RecursionError): e=limit_error("Expression depth limit reached.")
        d=e.diagnostic(source); r.changes.clear()
        rec.record("error",diagnostic=d,terminal=True)
        return rec.result("limit" if e.code=="EXECUTION_LIMIT" else "error",d)
