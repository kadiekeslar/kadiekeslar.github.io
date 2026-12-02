"""Language dispatch, separate from Flask and all visualization decisions."""
import re

from . import c, cpp, python, sml
from .python_control import execute_control
from ..limits import Limits

ENGINES = {"python": python.execute, "c": c.execute, "cpp": cpp.execute, "sml": sml.execute}


class LanguageChoiceRequired(Exception):
    def __init__(self, languages):
        self.languages = languages


def detect_language(source):
    # Strip comments/strings before looking for distinctive syntax. These hints
    # choose a parser, never authorize a feature; each parser validates all input.
    text = re.sub(r'"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'|//[^\n]*|/\*.*?\*/|\(\*.*?\*\)', ' ', source, flags=re.S)
    if re.search(r'\b(val|fun|datatype)\s+[A-Za-z][A-Za-z_0-9]*(?=\s|=|\()|=>|::', text) and not re.search(r'\bstd\s*::', text):
        return "sml"
    if re.search(r'\bstd\s*::|\b(class|namespace|template)\b|#\s*include\s*<(iostream|vector|string)>', text):
        return "cpp"
    if re.search(r'\b(int|char|void|struct|float|double)\s+[A-Za-z_*]|\bint\s*\*+\s*[A-Za-z]|#\s*include', text):
        raise LanguageChoiceRequired(["c", "cpp"])
    if ";" in text:
        raise LanguageChoiceRequired(["python", "c", "cpp", "sml"])
    return "python"


def execute(source, language=None, limits=None):
    # Omitted language keeps the original Python API response byte-for-byte.
    legacy = language is None
    if language == "auto":
        try:
            oversized = len(source.encode("utf-8")) > (limits or Limits()).source_bytes
        except UnicodeEncodeError:
            oversized = True
        if oversized:
            # Limits and invalid Unicode are language-independent; do not spend
            # work detecting a source that cannot be accepted in any language.
            return python.execute(source, limits)
    selected = detect_language(source) if language == "auto" else language or "python"
    result = ENGINES[selected](source, limits)
    if not legacy and selected == "python" and (result.get("diagnostic") or {}).get("code") == "UNSUPPORTED_SYNTAX":
        result = execute_control(source, limits)
    if not legacy:
        result["language"] = selected
    return result
