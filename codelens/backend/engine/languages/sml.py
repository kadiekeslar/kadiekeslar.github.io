"""SML dispatch: preserve scalar semantics and use the functional evaluator for list/function programs."""
import re
from .scalars import execute_scalars
from .sml_functions import execute as execute_functions

def execute(source, limits=None):
    result = execute_scalars(source, limits, sml=True)
    if (result.get("diagnostic") or {}).get("code") == "UNSUPPORTED_SYNTAX" and re.search(r"\bfun\b", source):
        return execute_functions(source, limits)
    return result
