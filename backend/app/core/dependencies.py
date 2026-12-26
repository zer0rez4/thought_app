from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.database import get_db
from app.database.models import UserBase
from app.core.jwt import decode_token
from app.services.user import (
    check_user_active, get_user_by_id,
    check_user_verified_email
)
from app.services.auth import check_session_version


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login") 


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_db)
) -> UserBase:

    payload = decode_token(token)

    if payload is None:
        raise HTTPException(
            status_code = status.HTTP_401_UNAUTHORIZED,
            detail = 'invalid token'
        )
    
    if payload.get('type') != 'access':
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='invalid token type'
        )

    try:
        user_id = int(payload.get('sub'))
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='invalid token payload'
        )

    user = await get_user_by_id(db=db, user_id=user_id)

    check_session_version(user, payload.get('session_version'))
    check_user_verified_email(user=user)
    check_user_active(user=user)

    return user
