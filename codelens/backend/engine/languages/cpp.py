"""C++ entry point. First subset intentionally shares C's int syntax.

Objects/vectors/references need their own semantics here before being enabled.
"""
from .scalars import execute_scalars


def execute(source, limits=None):
    return execute_scalars(source, limits)
