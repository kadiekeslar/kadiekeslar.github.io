from flask import Blueprint, jsonify, request

from engine import execute

api = Blueprint("api", __name__)


@api.get("/health")
def health():
    return {"status": "ok", "stage": "variables-arrays", "learnerImplementationRequired": False,
            "schemaVersion": 1, "concepts": ["variables", "arrays"]}


@api.post("/execute")
def execute_code():
    if not request.is_json:
        return jsonify(error={"code": "INVALID_REQUEST", "message": "Send a JSON object with a source string."}), 400
    payload = request.get_json()
    if not isinstance(payload, dict) or not isinstance(payload.get("source"), str):
        return jsonify(error={"code": "INVALID_REQUEST", "message": "The source field must be a string."}), 400
    return jsonify(execute(payload["source"]))
