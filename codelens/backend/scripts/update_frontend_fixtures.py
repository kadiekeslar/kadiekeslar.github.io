"""Regenerate shared traces after an intentional API contract change."""

import json
from pathlib import Path

from app import create_app

path = Path(__file__).resolve().parents[2] / "frontend/tests/fixtures/executions.json"
fixtures = json.loads(path.read_text())
client = create_app({"TESTING": True}).test_client()
for fixture in fixtures.values():
    response = client.post("/api/execute", json={"source": fixture["source"], **({"language": fixture["language"]} if "language" in fixture else {})})
    assert response.status_code == 200
    fixture["trace"] = response.json
path.write_text(json.dumps(fixtures, indent=2) + "\n")
print(f"Updated {len(fixtures)} frontend fixtures from the real Flask endpoint.")
