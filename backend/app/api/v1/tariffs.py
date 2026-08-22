from typing import List
from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import get_tariff_service, get_subscription_service, get_current_active_user, require_role
from app.schemas import TariffCreate, TariffUpdate, TariffResponse, SubscriptionCreate, SubscriptionResponse
from app.services.tariff import TariffService, SubscriptionService
from app.models import User, UserRole


router = APIRouter(prefix="/tariffs", tags=["tariffs"])


@router.post("", response_model=TariffResponse, status_code=status.HTTP_201_CREATED)
async def create_tariff(
    tariff_data: TariffCreate,
    tariff_service: TariffService = Depends(get_tariff_service),
    current_user: User = Depends(require_role(UserRole.ADMIN))
):
    return await tariff_service.create(tariff_data)


@router.get("", response_model=List[TariffResponse])
async def list_tariffs(
    active_only: bool = False,
    tariff_service: TariffService = Depends(get_tariff_service),
    current_user: User = Depends(get_current_active_user)
):
    return await tariff_service.get_all(active_only)


@router.get("/{tariff_id}", response_model=TariffResponse)
async def get_tariff(
    tariff_id: int,
    tariff_service: TariffService = Depends(get_tariff_service),
    current_user: User = Depends(get_current_active_user)
):
    tariff = await tariff_service.get_by_id(tariff_id)
    if not tariff:
        raise HTTPException(status_code=404, detail="Tariff not found")
    return tariff


@router.put("/{tariff_id}", response_model=TariffResponse)
async def update_tariff(
    tariff_id: int,
    tariff_data: TariffUpdate,
    tariff_service: TariffService = Depends(get_tariff_service),
    current_user: User = Depends(require_role(UserRole.ADMIN))
):
    tariff = await tariff_service.update(tariff_id, tariff_data)
    if not tariff:
        raise HTTPException(status_code=404, detail="Tariff not found")
    return tariff


@router.delete("/{tariff_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_tariff(
    tariff_id: int,
    tariff_service: TariffService = Depends(get_tariff_service),
    current_user: User = Depends(require_role(UserRole.ADMIN))
):
    success = await tariff_service.delete(tariff_id)
    if not success:
        raise HTTPException(status_code=404, detail="Tariff not found")


subscription_router = APIRouter(prefix="/subscriptions", tags=["subscriptions"])


@subscription_router.post("", response_model=SubscriptionResponse, status_code=status.HTTP_201_CREATED)
async def create_subscription(
    sub_data: SubscriptionCreate,
    sub_service: SubscriptionService = Depends(get_subscription_service),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    return await sub_service.create(sub_data)


@subscription_router.get("", response_model=List[SubscriptionResponse])
async def list_user_subscriptions(
    sub_service: SubscriptionService = Depends(get_subscription_service),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role == UserRole.ADMIN:
        from sqlalchemy import select
        from app.models import Subscription
        result = await sub_service.db.execute(
            select(Subscription).order_by(Subscription.created_at.desc())
        )
        return result.scalars().all()
    return await sub_service.get_user_subscriptions(current_user.id)


@subscription_router.delete("/{subscription_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_subscription(
    subscription_id: int,
    sub_service: SubscriptionService = Depends(get_subscription_service),
    current_user: User = Depends(get_current_active_user)
):
    success = await sub_service.cancel(subscription_id)
    if not success:
        raise HTTPException(status_code=404, detail="Subscription not found")


@subscription_router.get("/check-access/{plate}")
async def check_subscription_access(
    plate: str,
    sub_service: SubscriptionService = Depends(get_subscription_service),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    has_access = await sub_service.check_access(plate)
    return {"plate": plate.upper(), "has_subscription": has_access}