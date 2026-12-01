"""Coordinates validation, statements, transactions, and trace recording."""

import ast

from . import expressions, statements
from .errors import EngineError
from .parser import parse_source
from .snapshots import TraceRecorder
from .values import Runtime


def execute(source, limits=None):
    runtime = Runtime(limits)
    recorder = TraceRecorder(runtime, source)
    try:
        recorder.record("initial")
        tree = parse_source(source, runtime.limits)
        for statement in tree.body:
            checkpoint = runtime.checkpoint()
            try:
                runtime.tick(statement)
                if isinstance(statement, ast.Assign):
                    statements.execute_assignment(statement, runtime)
                else:  # Validator allows only Assign and Expr statements.
                    expressions.evaluate_expression(statement.value, runtime)
                recorder.record("statement", statement)
            except EngineError:
                runtime.restore(checkpoint)
                raise
        recorder.record("complete", terminal=True)
        return recorder.result("completed")
    except EngineError as error:
        diagnostic = error.diagnostic(source)
        runtime.changes.clear()
        recorder.record("error", diagnostic=diagnostic, terminal=True)
        status = "limit" if error.code == "EXECUTION_LIMIT" else "error"
        return recorder.result(status, diagnostic)
