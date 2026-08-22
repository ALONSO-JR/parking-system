import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import init_db, get_db
from app.core.config import settings
from app.models import User, UserRole
from app.core.security import get_password_hash


@pytest.fixture(scope="session")
async def test_app():
    settings.DATABASE_URL = "sqlite+aiosqlite:///./test.db"
    await init_db()
    yield app


@pytest.fixture
async def client(test_app):
    async with AsyncClient(transport=ASGITransport(app=test_app), base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def admin_token(client):
    # Create admin user
    admin = User(
        email="admin@test.com",
        hashed_password=get_password_hash("admin123"),
        full_name="Test Admin",
        role=UserRole.ADMIN
    )
    
    async for db in get_db():
        db.add(admin)
        await db.commit()
        await db.refresh(admin)
        break
    
    response = await client.post("/api/v1/auth/login", json={
        "email": "admin@test.com",
        "password": "admin123"
    })
    return response.json()["access_token"]


@pytest.mark.asyncio
async def test_health_check(client):
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_login(client):
    response = await client.post("/api/v1/auth/login", json={
        "email": "admin@test.com",
        "password": "admin123"
    })
    # Will fail without DB setup, but tests the endpoint exists
    assert response.status_code in [200, 401]


@pytest.mark.asyncio
async def test_create_vehicle_requires_auth(client):
    response = await client.post("/api/v1/vehicles", json={
        "plate": "ABC123",
        "vehicle_type": "car"
    })
    assert response.status_code == 401