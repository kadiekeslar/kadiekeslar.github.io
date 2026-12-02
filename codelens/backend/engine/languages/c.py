"""C interpreter entry point: local integer/pointer/array storage, bounded IR."""
from ..errors import EngineError
from ..snapshots import TraceRecorder
from .c_memory import CMemory
from .c_parser import CParser, HINT


def execute(source, limits=None):
    runtime = CMemory(limits)
    recorder = TraceRecorder(runtime, source)
    try:
        recorder.record("initial")
        program = CParser(source, runtime).parse()
        for statement in program:
            checkpoint = runtime.checkpoint()
            try:
                runtime.statement(statement)
                recorder.record("statement", statement.token)
            except EngineError:
                runtime.restore(checkpoint)
                raise
        recorder.record("complete", terminal=True)
        result = recorder.result("completed")
    except EngineError as error:
        if error.code == "UNSUPPORTED_SYNTAX":
            error.hint = HINT
        diagnostic = error.diagnostic(source)
        runtime.changes.clear()
        recorder.record("error", diagnostic=diagnostic, terminal=True)
        result = recorder.result("limit" if error.code == "EXECUTION_LIMIT" else "error", diagnostic)
    result["schemaVersion"] = 2
    return result
