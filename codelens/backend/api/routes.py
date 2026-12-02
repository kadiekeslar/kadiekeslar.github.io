from flask import Blueprint, jsonify, request

from engine.languages import ENGINES, LanguageChoiceRequired, execute

api = Blueprint("api", __name__)


@api.get("/health")
def health():
    return {"status": "ok", "stage": "variables-arrays", "learnerImplementationRequired": False,
            "schemaVersion": 1, "supportedSchemaVersions": [1, 2], "concepts": ["variables", "arrays"], "languages": list(ENGINES), "publicExecutionReady": False}


@api.post("/execute")
def execute_code():
    if not request.is_json:
        return jsonify(error={"code": "INVALID_REQUEST", "message": "Send a JSON object with a source string."}), 400
    payload = request.get_json()
    if not isinstance(payload, dict) or not isinstance(payload.get("source"), str):
        return jsonify(error={"code": "INVALID_REQUEST", "message": "The source field must be a string."}), 400
    language = payload.get("language")
    if language is not None and (not isinstance(language, str) or language not in {*ENGINES, "auto"}):
        return jsonify(error={"code": "INVALID_LANGUAGE", "message": "Use python, c, cpp, sml, or auto."}), 400
    try:
        # Keep the old source-only call compatible with existing clients/tests.
        result = execute(payload["source"]) if language is None else execute(payload["source"], language)
    except LanguageChoiceRequired as choice:
        return jsonify(error={"code": "AMBIGUOUS_LANGUAGE", "message": "This syntax fits more than one language.",
                              "languages": choice.languages}), 409
    return jsonify(result)
