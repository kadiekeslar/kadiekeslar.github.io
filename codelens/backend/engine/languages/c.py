"""C entry point: initialized int declarations and scalar reassignment only."""
from .scalars import execute_scalars


def execute(source, limits=None):
    return execute_scalars(source, limits)
