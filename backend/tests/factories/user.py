from app.database.models import UserBase
from app.core.security import hash_password

from tests.helpers.data import DEFAULT_USER

async def create_user_in_db(
    db, 
    email=DEFAULT_USER["email"], 
    password=DEFAULT_USER["password"], 
    name=DEFAULT_USER["name"],
    is_private=False,
    email_verified=True
):

    user = UserBase(
        email = email,
        hashed_password = hash_password(password),
        name = name,
        is_private = is_private,
        email_verified = email_verified
    )

    db.add(user)
    await db.flush()

    return user

