"""SML entry point: immutable integer val bindings (including shadowing)."""
from .scalars import execute_scalars


def execute(source, limits=None):
    return execute_scalars(source, limits, sml=True)
