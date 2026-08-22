from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models import User, UserRole
from app.schemas import UserCreate, UserUpdate
from app.core.security import get_password_hash, verify_password, create_access_token


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def authenticate(self, email: str, password: str) -> Optional[User]:
        result = await self.db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        
        if not user or not verify_password(password, user.hashed_password):
            return None
        
        if not user.is_active:
            return None
        
        return user
    
    async def create_user(self, user_data: UserCreate) -> User:
        hashed_password = get_password_hash(user_data.password)
        user = User(
            email=user_data.email,
            full_name=user_data.full_name,
            role=user_data.role,
            hashed_password=hashed_password
        )
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user
    
    async def get_user(self, user_id: int) -> Optional[User]:
        result = await self.db.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()
    
    async def get_user_by_email(self, email: str) -> Optional[User]:
        result = await self.db.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()
    
    async def update_user(self, user_id: int, user_data: UserUpdate) -> Optional[User]:
        user = await self.get_user(user_id)
        if not user:
            return None
        
        for field, value in user_data.model_dump(exclude_unset=True).items():
            if field == "password":
                setattr(user, "hashed_password", get_password_hash(value))
            else:
                setattr(user, field, value)
        
        await self.db.commit()
        await self.db.refresh(user)
        return user
    
    async def create_token(self, user: User) -> str:
        return create_access_token(data={"sub": str(user.id), "role": user.role.value})
    
    async def init_default_admin(self) -> User:
        admin = await self.get_user_by_email("admin@parking.local")
        if not admin:
            admin = await self.create_user(UserCreate(
                email="admin@parking.local",
                password="admin123",
                full_name="Administrador",
                role=UserRole.ADMIN
            ))
        return admin