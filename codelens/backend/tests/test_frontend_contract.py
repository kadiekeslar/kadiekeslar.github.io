"""Both the Python tests and React tests consume these real endpoint results."""

import json
from pathlib import Path

import pytest

FIXTURES = json.loads((Path(__file__).resolve().parents[2] / "frontend/tests/fixtures/executions.json").read_text())


@pytest.mark.parametrize("name", list(FIXTURES))
def test_frontend_fixture_matches_the_actual_api(client, name):
    fixture = FIXTURES[name]
    response = client.post("/api/execute", json={"source": fixture["source"], **({"language": fixture["language"]} if "language" in fixture else {})})
    assert response.status_code == 200
    assert response.json == fixture["trace"]
