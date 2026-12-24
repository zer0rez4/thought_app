from app.database.models import UserBase
from app.core.security import hash_password

from tests.helpers.data import DEFAULT_DB_USER

async def create_user_in_db(
    db, 
    email: str = DEFAULT_DB_USER["email"], 
    password: str = DEFAULT_DB_USER["password"], 
    name: str = DEFAULT_DB_USER["name"],
    is_private: bool = DEFAULT_DB_USER['is_private'],
    is_active: bool = DEFAULT_DB_USER['is_active'],
    email_verified: bool = DEFAULT_DB_USER['email_verified']
):

    user = UserBase(
        email=email,
        hashed_password=hash_password(password),
        name=name,
        is_private=is_private,
        is_active=is_active,
        email_verified=email_verified
    )

    db.add(user)
    await db.flush()

    return user

