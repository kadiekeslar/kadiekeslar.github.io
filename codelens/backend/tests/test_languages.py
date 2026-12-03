"""Contract and semantic boundaries for the first additional language engines."""
from dataclasses import replace

import pytest

from engine.languages import LanguageChoiceRequired, detect_language, execute
from engine.limits import Limits


@pytest.mark.parametrize("language,source,values", [
    ("c", "int x = 2;\nint y = x + 3 * 4;\nx = -(y - 2);", [2, 14, -12]),
    ("cpp", "int x = 2;\nint y = (x + 3) * 4;\nx = +y;", [2, 20, 20]),
    ("sml", "val x = 2;\nval y = x + 3 * 4;\nval x = ~(y - 2);", [2, 14, -12]),
])
def test_real_read_write_snapshots(language, source, values):
    trace = execute(source, language)
    assert trace["status"] == "completed"
    frames = trace["snapshots"]
    assert trace["language"] == language
    assert [s["line"] for s in frames] == [None, 1, 2, 3, None]
    assert [frames[1]["environment"]["x"]["value"], frames[2]["environment"]["y"]["value"], frames[3]["environment"]["x"]["value"]] == values
    assert frames[2]["changes"] == [{"kind": "read", "name": "x"}, {"kind": "write", "name": "y"}]
    assert frames[1]["environment"]["x"]["value"] == 2
    assert all(s["heap"] == {} for s in frames)  # scalars do not invent heap objects


@pytest.mark.parametrize("language,prefix", [("c", "int"), ("cpp", "int"), ("sml", "val")])
@pytest.mark.parametrize("expression,code", [("missing + 1", "UNDEFINED_NAME"), ("2147483647 + 1", "INTEGER_OVERFLOW"), ("50000 * 50000", "INTEGER_OVERFLOW")])
def test_runtime_errors_keep_last_snapshot(language, prefix, expression, code):
    trace = execute(f"{prefix} x = 2;\n{prefix} y = {expression};", language)
    assert trace["diagnostic"]["code"] == code
    assert trace["diagnostic"]["line"] == 2
    assert trace["snapshots"][-1]["environment"] == {"x": {"kind": "int", "value": 2}}
    assert trace["snapshots"][-1]["changes"] == []


@pytest.mark.parametrize("language,source", [
    ("c", "int x = 1; while (1) {}"), ("cpp", "int x = 1; system(1);"),
    ("sml", "val x = 1; fun loop x = loop x; datatype t = T;"),
    ("c", 'int x = 1; int y = "hello";'), ("cpp", "int x = 1; int y = x / 0;"),
    ("sml", "val x = 1; val y = [1, 2];"), ("c", "struct Node { int value; };"),
    ("cpp", "class A {};"), ("sml", "val x = 1; x = 2;"),
    ("c", "int x = 1; int y = 01;"), ("sml", "val x = -1;"),
])
def test_unsupported_program_validated_before_execution(language, source):
    trace = execute(source, language)
    assert trace["status"] == "error"
    assert trace["diagnostic"]["code"] == "UNSUPPORTED_SYNTAX"
    assert trace["snapshots"][-1]["environment"] == {}


@pytest.mark.parametrize("language", ["c", "cpp"])
def test_c_declarations_and_main(language):
    trace = execute("int main() {\n int n = 7;\n n = n + 2;\n return 0;\n}", language)
    assert trace["status"] == "completed"
    assert [s["line"] for s in trace["snapshots"]] == [None, 2, 3, 4, None]
    assert trace["snapshots"][-1]["environment"]["n"]["value"] == 9
    assert execute("x = 1;", language)["diagnostic"]["code"] == "UNDEFINED_NAME"
    assert execute("int x = 1; int x = 2;", language)["diagnostic"]["code"] == "DUPLICATE_NAME"
    assert execute("int main() {return 0; int x = 2;}", language)["status"] == "error"


def test_sml_shadowing_and_optional_separators():
    trace = execute("val x = 3\nval x = x * 2", "sml")
    assert trace["status"] == "completed"
    assert trace["snapshots"][1]["environment"]["x"]["value"] == 3
    assert trace["snapshots"][2]["environment"]["x"]["value"] == 6


@pytest.mark.parametrize("language,source", [
    ("c", "/* hello\n 世界 */\nint x = 1; // trailing\nx = x + 1;"),
    ("cpp", "/* comment */ int x = 1; // hi\nx = x + 1;"),
    ("sml", "(* comment (* nested *) *) val x = 1;\nval x = x + 1;"),
])
def test_comments_and_original_locations(language, source):
    trace = execute(source, language)
    assert trace["status"] == "completed"
    assert trace["snapshots"][-1]["environment"]["x"]["value"] == 2
    assert execute(source + ("\n(*" if language == "sml" else "\n/*"), language)["diagnostic"]["code"] == "SYNTAX_ERROR"


@pytest.mark.parametrize("language,prefix", [("c", "int"), ("cpp", "int"), ("sml", "val")])
def test_all_execution_budgets(language, prefix):
    source = f"{prefix} x = 1; {prefix} y = x + 1;"
    for limits in [replace(Limits(), ticks=1), replace(Limits(), ast_nodes=2), replace(Limits(), source_bytes=3), replace(Limits(), seconds=-1), replace(Limits(), snapshots=2), replace(Limits(), trace_bytes=4500), replace(Limits(), integer_bits=1)]:
        trace = execute(source, language, limits)
        assert trace["status"] == "limit"
        assert trace["snapshots"][-1]["event"] == "error"
    assert execute(f"{prefix} x = " + "(" * 60 + "1" + ")" * 60 + ";", language)["status"] == "limit"
    assert execute(f"{prefix} x = " + "+".join(["1"] * 60) + ";", language)["status"] == "limit"


def test_detection_does_not_guess_c_versus_cpp_or_use_keywords_in_strings():
    assert detect_language('text = "val int std::vector"') == "python"
    assert detect_language("val x = ~2") == "sml"
    assert detect_language("std::vector<int> x;") == "cpp"
    with pytest.raises(LanguageChoiceRequired) as result:
        detect_language("int x = 1;")
    assert result.value.languages == ["c", "cpp"]


def test_multilanguage_api_and_legacy_python(client):
    old = client.post("/api/execute", json={"source": "x = 2"}).json
    assert "language" not in old
    assert client.post("/api/execute", json={"source": "x = 2", "language": "auto"}).json["language"] == "python"
    for language, source in [("c", "int x = 2;"), ("cpp", "int x = 2;"), ("sml", "val x = 2;")]:
        result = client.post("/api/execute", json={"source": source, "language": language})
        assert result.status_code == 200
        assert result.json["status"] == "completed"
        assert result.json["language"] == language
    ambiguous = client.post("/api/execute", json={"source": "int x = 2;", "language": "auto"})
    assert ambiguous.status_code == 409
    assert ambiguous.json["error"]["languages"] == ["c", "cpp"]
    for language in ["rust", 1, [], {}]:
        assert client.post("/api/execute", json={"source": "", "language": language}).status_code == 400


def test_detection_disambiguates_keywords_used_as_names():
    assert detect_language("val = 2") == "python"
    assert detect_language("val x=2;") == "sml"
    assert detect_language("int = 2") == "python"
    with pytest.raises(LanguageChoiceRequired):
        detect_language("int val = 2;")


def test_auto_limits_before_detection(client):
    response = client.post("/api/execute", json={"source": "int x;" * 2000, "language": "auto"})
    assert response.json["status"] == "limit"
    for language in ["c", "cpp", "sml", "auto"]:
        response = client.post("/api/execute", json={"source": "\ud800", "language": language})
        assert response.status_code == 200
        assert response.json["diagnostic"]["code"] == "SYNTAX_ERROR"


@pytest.mark.parametrize("language,source", [("c", "int x = 1++2;"), ("cpp", "int x = 1--2;"), ("sml", "val x = 1+~2;")])
def test_never_reinterpret_combined_operators(language, source):
    assert execute(source, language)["diagnostic"]["code"] == "UNSUPPORTED_SYNTAX"


@pytest.mark.parametrize("language,prefix", [("c", "int"), ("cpp", "int"), ("sml", "val")])
def test_lexically_separate_operators(language, prefix):
    expression = "1 + ~2" if language == "sml" else "1 + +2"
    trace = execute(f"{prefix} x = {expression};", language)
    assert trace["status"] == "completed"
    assert trace["snapshots"][-1]["environment"]["x"]["value"] == (-1 if language == "sml" else 3)


@pytest.mark.parametrize("language,prefix", [("c", "int"), ("cpp", "int"), ("sml", "val")])
def test_eof_newlines_and_locations_are_safe(client, language, prefix):
    trace = client.post("/api/execute", json={"source": f"{prefix} x =\n", "language": language})
    assert trace.status_code == 200
    assert trace.json["status"] == "error"
    assert trace.json["diagnostic"]["line"] == 2
    for ending in ["\r\n", "\r"]:
        result = execute(f"{prefix} x = 1;{ending}{prefix} y = missing;", language)
        assert result["diagnostic"]["line"] == 2


@pytest.mark.parametrize("language,prefix", [("c", "int"), ("cpp", "int"), ("sml", "val")])
def test_integer_boundaries_and_negation(language, prefix):
    sign = "~" if language == "sml" else "-"
    trace = execute(f"{prefix} x = {sign}2147483647 - 1;", language)
    assert trace["status"] == "completed"
    assert trace["snapshots"][-1]["environment"]["x"]["value"] == -(2**31)
    trace = execute(f"{prefix} x = {sign}2147483647 - 1; {prefix} y = {sign}x;", language)
    assert trace["diagnostic"]["code"] == "INTEGER_OVERFLOW"
    assert trace["snapshots"][-1]["environment"] == {"x": {"kind": "int", "value": -(2**31)}}
