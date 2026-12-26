from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.settings import settings
from app.core.jwt import create_access_token, create_refresh_token, decode_token
from app.core.security import hash_token
from app.database.models import RefreshTokenBase, UserBase
from app.schemas.token import TokenResponse
from app.services.user import check_user_active, check_user_verified_email


def generate_tokens(
        user: UserBase,
        db: AsyncSession
) -> TokenResponse:
    to_encode = {
        'sub': str(user.id),
        'session_version': user.session_version
    }

    access_expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    refresh_expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
  
    access_token = create_access_token(
        data=to_encode,
        expire=access_expire
    )

    refresh_token = create_refresh_token(
        data=to_encode,
        expire=refresh_expire
    )

    refresh_token_db = RefreshTokenBase(
        user_id=user.id,
        hashed_token=hash_token(refresh_token),
        expires_at=refresh_expire,
    )

    db.add(refresh_token_db)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token
    )


async def validate_refresh_token(
        token: str,
        db: AsyncSession,
) -> tuple[UserBase, RefreshTokenBase]:
    
    payload = decode_token(token)

    if payload is None:
        raise HTTPException(
            status_code = status.HTTP_401_UNAUTHORIZED,
            detail = 'invalid token'
        )
    
    if payload.get('type') != 'refresh':
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='invalid token type'
        )

    result = await db.execute(
        select(RefreshTokenBase, UserBase)
        .join(
            UserBase,
            RefreshTokenBase.user_id == UserBase.id
        )
        .where(
            RefreshTokenBase.hashed_token == hash_token(token)
        )
    )

    row = result.one_or_none()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='invalid refresh token'
        )

    refresh_token_db, user = row

    if refresh_token_db.revoked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='token is inactive'
        )

    if payload.get('sub') != str(user.id):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='invalid token'
        )

    check_session_version(user, payload.get('session_version'))
    check_user_verified_email(user=user)
    check_user_active(user=user)

    return user, refresh_token_db


def check_session_version(
    user: UserBase,
    session_version: int | None
) -> None:
    if type(session_version) is not int or session_version != user.session_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='session is no longer valid'
        )


def revoke_refresh_token(
        refresh_token_db: RefreshTokenBase
) -> None:

    refresh_token_db.revoked = True


async def invalidate_all_sessions(
        user_id: int,
        db: AsyncSession
) -> None:

    await db.execute(
        update(UserBase)
        .where(UserBase.id == user_id)
        .values(
            session_version=UserBase.session_version + 1
        )
    )

    await db.execute(
        update(RefreshTokenBase)
        .where(
            RefreshTokenBase.user_id == user_id,
            RefreshTokenBase.revoked.is_(False)
        )
        .values(
            revoked=True
        )
    )
