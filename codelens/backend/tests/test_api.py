import json

import pytest


def test_health_is_honest_about_stage(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json["learnerImplementationRequired"] is True


def test_execute_contract(client):
    response = client.post("/api/execute", json={"source": ""})
    assert response.status_code == 200
    assert response.json["schemaVersion"] == 1
    assert response.json["status"] == "completed"
    assert response.json["snapshots"][0]["event"] == "initial"


@pytest.mark.parametrize("payload", [None, [], "source", {}, {"source": 1}, {"source": None}])
def test_invalid_request_shape(client, payload):
    response = client.post("/api/execute", data=json.dumps(payload), content_type="application/json")
    assert response.status_code == 400
    assert response.json["error"]["code"] == "INVALID_REQUEST"


def test_bad_json_and_wrong_content_type(client):
    for body, content_type in [("{", "application/json"), ("x=1", "text/plain")]:
        response = client.post("/api/execute", data=body, content_type=content_type)
        assert response.status_code == 400
        assert response.is_json


@pytest.mark.parametrize("source,code", [("x =", "SYNTAX_ERROR"), ("import os", "UNSUPPORTED_SYNTAX"),
                                       ("x = 1", "IMPLEMENTATION_REQUIRED"), ("while True: pass", "UNSUPPORTED_SYNTAX")])
def test_program_errors_are_structured_traces(client, source, code):
    response = client.post("/api/execute", json={"source": source})
    assert response.status_code == 200
    assert response.json["diagnostic"]["code"] == code
    assert response.json["snapshots"][-1]["event"] == "error"


def test_request_and_source_size_limits(client):
    assert client.post("/api/execute", json={"source": "a" * 40000}).status_code == 413
    response = client.post("/api/execute", json={"source": "a" * 9000})
    assert response.status_code == 200
    assert response.json["status"] == "limit"


def test_internal_errors_do_not_leak_details(client, monkeypatch):
    def broken(source):
        raise RuntimeError("private detail")
    monkeypatch.setattr("api.routes.execute", broken)
    response = client.post("/api/execute", json={"source": ""})
    assert response.status_code == 500
    assert response.json["error"]["code"] == "INTERNAL_ERROR"
    assert "private detail" not in response.text


def test_requests_have_independent_runtime_state(client):
    first = client.post("/api/execute", json={"source": "x = 1"}).json
    second = client.post("/api/execute", json={"source": ""}).json
    assert first["status"] == "error"
    assert second["status"] == "completed"
    assert second["snapshots"][0]["environment"] == {}
