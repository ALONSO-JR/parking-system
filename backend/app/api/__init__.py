from fastapi import APIRouter

from app.api.v1 import auth, vehicles, parking, tariffs, hardware

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth")
api_router.include_router(vehicles.router, prefix="/vehicles")
api_router.include_router(parking.router, prefix="/parking")
api_router.include_router(tariffs.router, prefix="/tariffs")
api_router.include_router(tariffs.subscription_router)
api_router.include_router(hardware.router, prefix="/hardware")


@api_router.get("/health")
async def health_check():
    return {"status": "ok", "service": "parking-system"}