import json
import os
from io import BytesIO

# Ensure tests always run against an isolated SQLite DB instead of .env Postgres.
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["DB_SCHEMA"] = ""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import Settings, get_settings
from app.database import Base, get_db
from app.main import app
from app.routers.tracts import MAX_IMAGE_BYTES, RICH_TEXT_PREFIX, compute_reading_minutes, plain_rich_text

TEST_API_KEY = "test-admin-secret"
VALID_PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


@pytest.fixture()
def env(tmp_path, monkeypatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    test_settings = Settings(
        database_url="sqlite://",
        api_key=TEST_API_KEY,
        upload_dir=str(tmp_path / "uploads"),
    )

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    def override_get_settings():
        return test_settings

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_settings] = override_get_settings
    monkeypatch.setattr("app.dependencies.get_settings", override_get_settings)
    monkeypatch.setattr("app.routers.tracts.get_settings", override_get_settings)
    monkeypatch.setattr("app.main.init_db", lambda: None)
    monkeypatch.setattr("app.main.seed_if_empty", lambda _db: None)

    with TestClient(app) as client:
        yield client, test_settings

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def _sample_tract_payload(slug: str = "grace-and-peace", **overrides) -> dict:
    rich_block = RICH_TEXT_PREFIX + json.dumps(
        {
            "font": "Newsreader",
            "runs": [
                {"text": "Walking faithfully ", "bold": True, "font": "Newsreader"},
                {"text": "in quiet hope.", "italic": True},
            ],
        }
    )
    payload = {
        "title": "Grace and Peace",
        "slug": slug,
        "author": "Pastor Gideon",
        "date": "2026-12-20",
        "excerpt": "A short reflection on steady faith.",
        "tags": ["grace", "hope"],
        "blocks": [
            {"type": "paragraph", "text": rich_block},
            {"type": "paragraph", "text": "Plain closing encouragement."},
        ],
        "closing_note": "Read slowly today.",
        "status": "published",
        "featured": False,
    }
    payload.update(overrides)
    return payload


def test_plain_rich_text_and_reading_minutes():
    rich = RICH_TEXT_PREFIX + json.dumps(
        {"font": "Newsreader", "runs": [{"text": "Hello ", "bold": True}, {"text": "world"}]}
    )
    media = RICH_TEXT_PREFIX + json.dumps(
        {"runs": [], "media": {"kind": "image", "url": "/uploads/a.png", "label": "Sunrise hills"}}
    )
    assert plain_rich_text(rich) == "Hello world"
    assert plain_rich_text(media) == "Sunrise hills"
    assert plain_rich_text("Regular text") == "Regular text"
    assert plain_rich_text(RICH_TEXT_PREFIX + "{not-json") == RICH_TEXT_PREFIX + "{not-json"

    # 200 JSON-key-heavy blocks with 1 actual word each should not inflate beyond 1 min
    blocks = [{"type": "paragraph", "text": RICH_TEXT_PREFIX + json.dumps({
        "font": "Newsreader",
        "runs": [{"text": "faith", "bold": True, "italic": True, "underline": True, "color": "#112233"}],
    })} for _ in range(100)]
    assert compute_reading_minutes(blocks) == 1


def test_admin_auth_fails_closed_and_validates_key(env):
    client, test_settings = env

    # Missing header -> 401
    assert client.get("/tracts/admin").status_code == 401
    # Wrong key -> 401
    assert client.get("/tracts/admin", headers={"X-API-Key": "wrong"}).status_code == 401
    # Valid key -> 200
    assert client.get("/tracts/admin", headers={"X-API-Key": TEST_API_KEY}).status_code == 200

    # Empty configured API_KEY -> 503 fail closed
    test_settings.api_key = ""
    res = client.get("/tracts/admin", headers={"X-API-Key": ""})
    assert res.status_code == 503


def test_tract_crud_search_ignores_rich_json_and_slug_immutable(env):
    client, _ = env
    headers = {"X-API-Key": TEST_API_KEY}

    created = client.post("/tracts/admin", json=_sample_tract_payload(), headers=headers)
    assert created.status_code == 201
    tract_id = created.json()["id"]

    # Search matches real text inside rich runs
    res_match = client.get("/tracts", params={"q": "quiet hope"})
    assert res_match.status_code == 200
    assert len(res_match.json()) == 1

    # Search does NOT match rich-text JSON metadata or font names
    assert client.get("/tracts", params={"q": "Newsreader"}).json() == []
    assert client.get("/tracts", params={"q": "ETW-RICH-1"}).json() == []
    assert client.get("/tracts", params={"q": "runs"}).json() == []

    # Changing slug on update returns 409
    bad_update = client.put(
        f"/tracts/admin/{tract_id}",
        json=_sample_tract_payload(slug="different-slug"),
        headers=headers,
    )
    assert bad_update.status_code == 409

    # Updating title with same slug succeeds
    good_update = client.put(
        f"/tracts/admin/{tract_id}",
        json=_sample_tract_payload(title="Grace and Peace Revised"),
        headers=headers,
    )
    assert good_update.status_code == 200
    assert good_update.json()["title"] == "Grace and Peace Revised"


def test_image_upload_validates_magic_bytes_and_size(env):
    client, _ = env
    headers = {"X-API-Key": TEST_API_KEY}

    # Valid PNG accepted
    ok = client.post(
        "/tracts/admin/upload-image",
        files={"file": ("test.png", BytesIO(VALID_PNG), "image/png")},
        headers=headers,
    )
    assert ok.status_code == 200
    assert ok.json()["url"].startswith("/uploads/")
    assert ok.json()["url"].endswith(".png")

    # Spoofed MIME type (text disguised as PNG) rejected
    spoofed = client.post(
        "/tracts/admin/upload-image",
        files={"file": ("evil.png", BytesIO(b"not a real png file"), "image/png")},
        headers=headers,
    )
    assert spoofed.status_code == 400

    # Oversized upload rejected with 413
    oversized = VALID_PNG + b"\x00" * (MAX_IMAGE_BYTES + 10)
    too_big = client.post(
        "/tracts/admin/upload-image",
        files={"file": ("big.png", BytesIO(oversized), "image/png")},
        headers=headers,
    )
    assert too_big.status_code == 413


def test_subscriber_consent_duplicate_and_resubscribe(env):
    client, _ = env
    headers = {"X-API-Key": TEST_API_KEY}

    # Consent must be true
    denied = client.post("/subscribers", json={"email": "reader@example.com", "consent": False})
    assert denied.status_code == 422

    # First subscribe
    first = client.post("/subscribers", json={"email": "Reader@Example.com", "consent": True})
    assert first.status_code == 201
    assert first.json()["status"] == "subscribed"
    assert first.json()["email"] == "reader@example.com"

    # Duplicate subscribe
    dup = client.post("/subscribers", json={"email": "reader@example.com", "consent": True})
    assert dup.status_code == 201
    assert dup.json()["status"] == "already_subscribed"

    # Simulate inactive subscriber and verify resubscribe
    from app.models.subscriber import Subscriber

    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    sub = db.query(Subscriber).filter(Subscriber.email == "reader@example.com").one()
    sub.active = False
    db.commit()
    try:
        next(db_gen)
    except StopIteration:
        pass

    resub = client.post("/subscribers", json={"email": "reader@example.com", "consent": True})
    assert resub.status_code == 201
    assert resub.json()["status"] == "resubscribed"

    # Admin list sees subscriber
    listed = client.get("/subscribers/admin", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1


def test_writing_type_default_persistence_filtering_and_validation(env):
    client, _ = env
    headers = {"X-API-Key": TEST_API_KEY}

    # Omitted writing_type defaults to "reflection"
    r1 = client.post("/tracts/admin", json=_sample_tract_payload(slug="daily-mercy"), headers=headers)
    assert r1.status_code == 201
    assert r1.json()["writing_type"] == "reflection"

    # Explicit "biblical-tract" persists and serializes
    r2 = client.post(
        "/tracts/admin",
        json=_sample_tract_payload(slug="what-is-baptism", writing_type="biblical-tract"),
        headers=headers,
    )
    assert r2.status_code == 201
    assert r2.json()["writing_type"] == "biblical-tract"

    # Invalid writing_type rejected with 422
    r_bad = client.post(
        "/tracts/admin",
        json=_sample_tract_payload(slug="bad-type", writing_type="newsletter"),
        headers=headers,
    )
    assert r_bad.status_code == 422

    # Filtering by writing_type returns only matching records
    only_tracts = client.get("/tracts", params={"writing_type": "biblical-tract"})
    assert only_tracts.status_code == 200
    assert [item["slug"] for item in only_tracts.json()] == ["what-is-baptism"]

    only_reflections = client.get("/tracts", params={"writing_type": "reflection"})
    assert only_reflections.status_code == 200
    assert [item["slug"] for item in only_reflections.json()] == ["daily-mercy"]

    # Updating writing_type persists
    r2_id = r2.json()["id"]
    upd = client.put(
        f"/tracts/admin/{r2_id}",
        json=_sample_tract_payload(slug="what-is-baptism", writing_type="reflection"),
        headers=headers,
    )
    assert upd.status_code == 200
    assert upd.json()["writing_type"] == "reflection"


def test_unsubscribe_by_token_and_email_and_resubscribe(env):
    client, _ = env
    headers = {"X-API-Key": TEST_API_KEY}

    # Subscribe
    sub_res = client.post("/subscribers", json={"email": "peace@example.com", "consent": True})
    assert sub_res.status_code == 201

    # Grab private unsubscribe token from DB
    from app.models.subscriber import Subscriber

    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    sub = db.query(Subscriber).filter(Subscriber.email == "peace@example.com").one()
    token = sub.unsubscribe_token
    assert token
    try:
        next(db_gen)
    except StopIteration:
        pass

    # Neither token nor email -> 422
    assert client.post("/subscribers/unsubscribe", json={}).status_code == 422

    # Invalid token -> 404
    assert client.post("/subscribers/unsubscribe", json={"token": "bad-token"}).status_code == 404

    # Valid token unsubscribes
    unsub = client.post("/subscribers/unsubscribe", json={"token": token})
    assert unsub.status_code == 200
    assert unsub.json()["status"] == "unsubscribed"

    # Repeat token unsubscribe -> already_unsubscribed
    unsub_again = client.post("/subscribers/unsubscribe", json={"token": token})
    assert unsub_again.status_code == 200
    assert unsub_again.json()["status"] == "already_unsubscribed"

    # Admin list reflects inactive status & unsubscribed_at without leaking token
    listed = client.get("/subscribers/admin", headers=headers)
    assert listed.status_code == 200
    row = listed.json()[0]
    assert row["active"] is False
    assert row["unsubscribed_at"] is not None
    assert "unsubscribe_token" not in row

    # Resubscribe clears unsubscribed_at and sets active=True
    resub = client.post("/subscribers", json={"email": "peace@example.com", "consent": True})
    assert resub.status_code == 201
    assert resub.json()["status"] == "resubscribed"
    row_after = client.get("/subscribers/admin", headers=headers).json()[0]
    assert row_after["active"] is True
    assert row_after["unsubscribed_at"] is None

    # Email-based unsubscribe works and unknown email returns non-enumerating 200
    email_unsub = client.post("/subscribers/unsubscribe", json={"email": "PEACE@example.com"})
    assert email_unsub.status_code == 200
    assert email_unsub.json()["status"] == "unsubscribed"
    assert client.get("/subscribers/admin", headers=headers).json()[0]["active"] is False

    unknown_unsub = client.post("/subscribers/unsubscribe", json={"email": "nobody@example.com"})
    assert unknown_unsub.status_code == 200
    assert unknown_unsub.json()["status"] == "unsubscribed"


def test_admin_subscriber_update_and_delete(env):
    client, _ = env
    headers = {"X-API-Key": TEST_API_KEY}

    client.post("/subscribers", json={"email": "manage@example.com", "consent": True})
    sub_id = client.get("/subscribers/admin", headers=headers).json()[0]["id"]

    # Auth required
    assert client.patch(f"/subscribers/admin/{sub_id}", json={"active": False}).status_code == 401
    assert client.delete(f"/subscribers/admin/{sub_id}").status_code == 401

    # Deactivate
    deact = client.patch(f"/subscribers/admin/{sub_id}", json={"active": False}, headers=headers)
    assert deact.status_code == 200
    assert deact.json()["active"] is False
    assert deact.json()["unsubscribed_at"] is not None

    # Reactivate
    react = client.patch(f"/subscribers/admin/{sub_id}", json={"active": True}, headers=headers)
    assert react.status_code == 200
    assert react.json()["active"] is True
    assert react.json()["unsubscribed_at"] is None

    # Unknown id -> 404
    assert client.patch("/subscribers/admin/9999", json={"active": False}, headers=headers).status_code == 404
    assert client.delete("/subscribers/admin/9999", headers=headers).status_code == 404

    # Delete
    deleted = client.delete(f"/subscribers/admin/{sub_id}", headers=headers)
    assert deleted.status_code == 204
    assert client.get("/subscribers/admin", headers=headers).json() == []
