from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.models import ResourceUnit, User


def make_client(tmp_path):
    app = create_app(f"sqlite:///{tmp_path / 'test.db'}")
    return TestClient(app)


def register(client: TestClient, email: str = "reporter@example.com") -> tuple[str, dict]:
    response = client.post("/api/v1/auth/register", json={
        "name": "Test Reporter",
        "email": email,
        "password": "long-test-password",
    })
    assert response.status_code == 201
    body = response.json()
    return body["access_token"], body["user"]


def test_health_checks_and_database_connection(tmp_path):
    with make_client(tmp_path) as client:
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "ok"
        assert "database" in response.json()["services"]
        assert client.get("/api/health").status_code == 200


def test_cors_allows_frontend_origin(tmp_path):
    with make_client(tmp_path) as client:
        response = client.options("/api/health", headers={
            "Origin": "http://localhost:5174",
            "Access-Control-Request-Method": "GET",
        })
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == "http://localhost:5174"


def test_vercel_rejects_ephemeral_sqlite(tmp_path, monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    app = create_app(f"sqlite:///{tmp_path / 'vercel.db'}")

    with pytest.raises(RuntimeError, match="persistent PostgreSQL"):
        with TestClient(app):
            pass


def test_vercel_entrypoint_serves_frontend_and_api_from_one_origin():
    project_directory = Path(__file__).resolve().parents[2]
    if not (project_directory / "dist" / "index.html").is_file():
        pytest.skip("Build the frontend before testing the combined Vercel entrypoint.")

    from vercel_app import app

    with TestClient(app) as client:
        page = client.get("/")
        health = client.get("/api/health")

    assert page.status_code == 200
    assert "RESQNET" in page.text
    assert health.status_code == 200
    assert health.json()["status"] == "ok"


def test_authentication_and_incident_crud(tmp_path):
    app = create_app(f"sqlite:///{tmp_path / 'test.db'}")
    with TestClient(app) as client:
        token, user = register(client)
        headers = {"Authorization": f"Bearer {token}"}

        assert user["email"] == "reporter@example.com"
        assert client.get("/api/v1/auth/me", headers=headers).json()["id"] == user["id"]
        assert client.post("/api/v1/auth/login", json={
            "email": "reporter@example.com",
            "password": "long-test-password",
        }).status_code == 200

        created = client.post("/api/v1/incidents", headers=headers, json={
            "category": "Fire or smoke",
            "description": "Smoke is entering the building hallway.",
            "location": "12 Oak Street",
        })
        assert created.status_code == 201
        incident = created.json()["incident"]
        incident_id = incident["id"]
        assert incident["status"] == "In review"
        assert incident["isSimulated"] is False

        listed = client.get("/api/v1/incidents", headers=headers)
        assert listed.status_code == 200
        assert listed.json()["total"] == 1
        filtered = client.get("/api/v1/incidents?status=In+review", headers=headers)
        assert filtered.status_code == 200
        assert filtered.json()["total"] == 1
        assert client.get(f"/api/v1/incidents/{incident_id}", headers=headers).status_code == 200

        # A citizen may report and read their own incident, but cannot triage it.
        assert client.patch(f"/api/v1/incidents/{incident_id}", headers=headers, json={"priority": "High"}).status_code == 403
        assert client.delete(f"/api/v1/incidents/{incident_id}", headers=headers).status_code == 403

        dispatcher_token, dispatcher = register(client, "dispatcher@example.com")
        with app.state.session_factory() as db:
            dispatcher_user = db.get(User, dispatcher["id"])
            dispatcher_user.role = "dispatcher"
            db.commit()
        dispatcher_headers = {"Authorization": f"Bearer {dispatcher_token}"}
        updated = client.patch(f"/api/v1/incidents/{incident_id}", headers=dispatcher_headers, json={"priority": "High"})
        assert updated.status_code == 200
        assert updated.json()["incident"]["priority"] == "High"
        assert client.delete(f"/api/v1/incidents/{incident_id}", headers=dispatcher_headers).status_code == 204


def test_registration_rejects_duplicate_email(tmp_path):
    with make_client(tmp_path) as client:
        register(client)
        response = client.post("/api/v1/auth/register", json={
            "name": "Another Reporter",
            "email": "REPORTER@example.com",
            "password": "long-test-password",
        })
        assert response.status_code == 409


def test_analysis_uses_live_input_without_seed_data(tmp_path):
    with make_client(tmp_path) as client:
        token, _ = register(client)
        response = client.post("/api/v1/ai/analyze", headers={"Authorization": f"Bearer {token}"}, json={
            "category": "Fire or smoke",
            "description": "Active fire with smoke in a hallway.",
            "location": "12 Oak Street",
        })
        assert response.status_code == 200
        result = response.json()
        assert result["classification"] == "Fire or smoke"
        assert result["priority"] == "Critical"
        assert result["requiresHumanReview"] is True


def test_agent_run_and_dashboard_data_are_database_backed(tmp_path):
    with make_client(tmp_path) as client:
        token, _ = register(client)
        headers = {"Authorization": f"Bearer {token}"}
        incident_response = client.post("/api/v1/incidents", headers=headers, json={
            "category": "Medical assistance",
            "description": "A person is injured and needs medical assistance.",
            "location": "Central Park entrance",
        })
        incident_id = incident_response.json()["incident"]["id"]

        agents = client.get("/api/v1/ai/agents", headers=headers)
        assert agents.status_code == 200
        assert len(agents.json()["agents"]) == 6

        result = client.post(f"/api/v1/ai/agents/classification/run", headers=headers, json={"incidentId": incident_id})
        assert result.status_code == 200
        assert "Medical assistance" in result.json()["assessment"]

        analytics = client.get("/api/v1/analytics/summary", headers=headers)
        assert analytics.status_code == 403
        with client.app.state.session_factory() as db:
            citizen = db.query(User).filter_by(email="reporter@example.com").one()
            citizen.role = "dispatcher"
            db.commit()
        analytics = client.get("/api/v1/analytics/summary", headers=headers)
        assert analytics.status_code == 200
        reported = next(item for item in analytics.json()["measures"] if item["name"] == "Incidents reported")
        assert reported["currentValue"] == 1

        assert client.get("/api/v1/resources", headers=headers).json() == {"items": [], "total": 0}
        assert client.get("/api/v1/routes/recommendations", headers=headers).json() == {"recommendations": []}

        with client.app.state.session_factory() as db:
            resource = ResourceUnit(name="Engine 4", type="Fire", location="Central Station", status="Available")
            db.add(resource)
            db.commit()
            resource_id = resource.id

        resource_list = client.get("/api/v1/resources", headers=headers)
        assert resource_list.status_code == 200
        assert resource_list.json()["total"] == 1
        assert client.patch(f"/api/v1/resources/{resource_id}", headers=headers, json={"status": "Available"}).status_code == 200
        assert client.patch(f"/api/v1/resources/{resource_id}", headers=headers, json={"status": "Responding"}).status_code == 422

        route_response = client.get("/api/v1/routes/recommendations", headers=headers)
        assert route_response.status_code == 200
        recommendation = route_response.json()["recommendations"][0]
        assert recommendation["unit"] == "Engine 4"
        assert recommendation["eta"] is None