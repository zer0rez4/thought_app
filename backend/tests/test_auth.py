import pytest

from sqlalchemy import select, update
from datetime import datetime, timedelta, timezone

from app.database.models import EmailTokenBase, RefreshTokenBase, UserBase
from app.core.settings import settings
from app.core.security import verify_password, hash_token
from app.services.user import get_user_by_email

from tests.helpers.requests import (
    register_user,
    login_user,
    refresh_user,
    logout_user,
    verify_email,
    resend_verification_email,
    logout_all_user,
    send_reset_password_email,
    resend_send_reset_password_email,
    set_new_password,
    delete_user,
    get_users_me
)
from tests.helpers.assertions import (
    assert_tokens,
    assert_resend_email_tokens
)
from tests.helpers.data import DEFAULT_USER
from tests.utils.tokens import get_refresh_token, auth_headers
from tests.utils.db import (
    delete_refresh_token_from_db,
    get_email_token_from_db,
    delete_email_token_from_db
)

# ---------- REGISTER ----------

@pytest.mark.asyncio
async def test_register_success(
    client, 
    db, 
    email_sender_mock
):

    send_mock = email_sender_mock(
        "app.api.auth.send_verification_email"
    )
    
    response = await register_user(client)

    assert response.status_code == 201
    assert response.json()["detail"] == (
        "Registration successful. Check your email."
    )

    user = await get_user_by_email(
        db,
        DEFAULT_USER['email']
    )

    assert user.email_verified is False
    assert user.is_active is True

    send_mock.assert_awaited_once()

    email_call = send_mock.await_args.kwargs

    assert email_call["recipient"] == user.email
    assert email_call["user_name"] == user.name

    token = email_call["token"]
    assert isinstance(token, str)
    assert token

    result = await db.execute(
        select(EmailTokenBase).where(
            EmailTokenBase.user_id == user.id,
            EmailTokenBase.purpose == "email_verification"
        )
    )
    email_token = result.scalar_one()

    assert email_token.token_hash == hash_token(token)
    assert email_token.used_at is None
    assert email_token.expires_at > email_token.created_at


@pytest.mark.asyncio
async def test_register_existing_email(
    client,
    email_sender_mock
):

    send_mock = email_sender_mock(
        "app.api.auth.send_verification_email"
    )

    first_response = await register_user(client)
    assert first_response.status_code == 201

    response = await register_user(client)

    assert response.status_code == 409
    assert response.json()["detail"] == "User already exists"

    send_mock.assert_awaited_once()


@pytest.mark.asyncio
async def test_register_existing_email_different_case(
    client, 
    email_sender_mock
):

    send_mock = email_sender_mock(
        "app.api.auth.send_verification_email"
    )

    first_response = await register_user(client)
    assert first_response.status_code == 201

    response = await register_user(client, email="TEST@gmail.com")

    assert response.status_code == 409
    assert response.json()["detail"] == "User already exists"

    send_mock.assert_awaited_once()


@pytest.mark.asyncio
async def test_register_invalid_email(client):
    response = await register_user(client, email="just_email")

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_register_short_password(client):
    response = await register_user(client, password="1")

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_register_invalid_name(client):
    response = await register_user(client, name=" ")

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_register_without_name(client):
    response = await register_user(client, name=None)

    assert response.status_code == 422


# ---------- RESEND-VERIFICATION ----------

@pytest.mark.asyncio
async def test_resend_verification_success(
    client, 
    db, 
    email_sender_mock
):

    send_mock = email_sender_mock(
        "app.api.auth.send_verification_email"
    )

    register_response = await register_user(client)

    assert register_response.status_code == 201

    send_mock.assert_awaited_once()
    token = send_mock.await_args.kwargs["token"]

    token_from_db = await get_email_token_from_db(db, token)

    token_from_db.created_at = datetime.now(timezone.utc) - timedelta(seconds=settings.RESEND_VERIFICATION_COOLDOWN_SECONDS + 1)

    await db.flush()

    response = await resend_verification_email(client)

    assert response.status_code == 200
    assert response.json()['detail'] == 'Verification email sent. Check your email.'
    assert send_mock.await_count == 2

    assert_resend_email_tokens(send_mock)


@pytest.mark.asyncio
async def test_resend_verification_already_verified_user(client, authenticated_user):
    user_data = await authenticated_user()

    response = await resend_verification_email(
        client,
        user_data['user'].email
    )

    assert response.status_code == 409
    assert response.json()['detail'] == 'email is already verified'


@pytest.mark.asyncio
async def test_resend_verification_user_not_found(client):
    response = await resend_verification_email(client)

    assert response.status_code == 404
    assert response.json()['detail'] == 'User does not exist'


@pytest.mark.asyncio
async def test_resend_verification_within_cooldown(
    client, 
    email_sender_mock
):    

    send_mock = email_sender_mock(
        "app.api.auth.send_verification_email"
    )

    register_response = await register_user(client)

    assert register_response.status_code == 201

    send_mock.assert_awaited_once()

    response = await resend_verification_email(client)

    assert response.status_code == 429
    assert response.json()['detail'] == 'Please wait before requesting another email'
    send_mock.assert_awaited_once()

# ---------- VERIFY-EMAIL ----------

@pytest.mark.asyncio
async def test_verify_email_success(
    client,
    db,
    email_sender_mock
):

    send_mock = email_sender_mock(
        "app.api.auth.send_verification_email"
    )

    register_response = await register_user(client)
    
    assert register_response.status_code == 201

    send_mock.assert_awaited_once()
    token = send_mock.await_args.kwargs["token"]

    response = await verify_email(client, token)

    assert response.status_code == 200
    assert response.json()["detail"] == "email confirmed"

    user = await get_user_by_email(db, DEFAULT_USER["email"])

    assert user.email_verified is True

    token_from_db = await get_email_token_from_db(db, token)

    assert token_from_db.used_at is not None


@pytest.mark.asyncio
async def test_verify_email_expired_token(
    client, 
    db, 
    email_sender_mock
):

    send_mock = email_sender_mock(
        'app.api.auth.send_verification_email'
    )

    register_response = await register_user(client)
    
    assert register_response.status_code == 201

    send_mock.assert_awaited_once()
    token = send_mock.await_args.kwargs["token"]

    token_from_db = await get_email_token_from_db(db, token)

    token_from_db.expires_at = datetime.now(timezone.utc) - timedelta(minutes=settings.EMAIL_TOKEN_EXPIRE_MINUTES + 1)

    await db.flush()

    response = await verify_email(client, token)

    assert response.status_code == 403
    assert response.json()['detail'] == 'Token has expired'


@pytest.mark.asyncio
async def test_verify_email_no_token_in_db(
    client, 
    db, 
    email_sender_mock
):

    send_mock = email_sender_mock(
        'app.api.auth.send_verification_email'
    )

    register_response = await register_user(client)
    
    assert register_response.status_code == 201

    send_mock.assert_awaited_once()
    token = send_mock.await_args.kwargs["token"]

    await delete_email_token_from_db(db, token)

    response = await verify_email(client, token)

    assert response.status_code == 400
    assert response.json()['detail'] == 'Invalid token'


@pytest.mark.asyncio
async def test_verify_email_incorrect_purpose(
    client, 
    db, 
    email_sender_mock
):

    send_mock = email_sender_mock(
        'app.api.auth.send_verification_email'
    )

    register_response = await register_user(client)
    
    assert register_response.status_code == 201

    send_mock.assert_awaited_once()
    token = send_mock.await_args.kwargs["token"]

    token_from_db = await get_email_token_from_db(db, token)

    token_from_db.purpose = "incorrect_purpose"

    await db.flush()

    response = await verify_email(client, token)

    assert response.status_code == 400
    assert response.json()['detail'] == 'Invalid token purpose'


@pytest.mark.asyncio
async def test_verify_email_used_token(
    client, 
    db, 
    email_sender_mock
):

    send_mock = email_sender_mock(
        'app.api.auth.send_verification_email'
    )

    register_response = await register_user(client)
    
    assert register_response.status_code == 201

    send_mock.assert_awaited_once()
    token = send_mock.await_args.kwargs["token"]

    token_from_db = await get_email_token_from_db(db, token)

    token_from_db.used_at = datetime.now(timezone.utc)

    await db.flush()

    response = await verify_email(client, token)

    assert response.status_code == 400
    assert response.json()['detail'] == 'Token has already been used'


@pytest.mark.asyncio
async def test_verify_email_already_verified_user(
    client, 
    db, 
    email_sender_mock
):

    send_mock = email_sender_mock(
        'app.api.auth.send_verification_email'
    )

    register_response = await register_user(client)
    
    assert register_response.status_code == 201

    send_mock.assert_awaited_once()
    token = send_mock.await_args.kwargs["token"]

    user = await get_user_by_email(db, DEFAULT_USER['email'])

    user.email_verified = True

    await db.flush()

    response = await verify_email(client, token)

    assert response.status_code == 409
    assert response.json()['detail'] == 'Email is already verified'

    
# ---------- LOGIN ----------

@pytest.mark.asyncio
async def test_login_success(client, authenticated_user):
    await authenticated_user()

    response = await login_user(client)

    assert response.status_code == 200

    assert_tokens(response.json())


@pytest.mark.asyncio
async def test_login_success_different_case(
    client, 
    authenticated_user
):
    
    await authenticated_user()

    response = await login_user(client, email="TEST@gmail.com")

    assert response.status_code == 200

    assert_tokens(response.json())


@pytest.mark.asyncio
async def test_login_wrong_password(client, authenticated_user):
    await authenticated_user()

    response = await login_user(client, password='87654321')

    assert response.status_code == 401
    assert response.json()['detail'] == 'password is incorrect'


@pytest.mark.asyncio
async def test_login_unknown_user(client):
    response = await login_user(client)

    assert response.status_code == 404
    assert response.json()['detail'] == 'User does not exist'


@pytest.mark.asyncio
async def test_login_deleted_user(client, authenticated_user):
    user_data = await authenticated_user()
    
    delete_response = await delete_user(client, user_data['access_token'])

    assert delete_response.status_code == 204

    response = await login_user(client)

    assert response.status_code == 403
    assert response.json()['detail'] == 'account is deleted'


# ---------- REFRESH ----------
@pytest.mark.asyncio
async def test_refresh_success(client, authenticated_user):
    user_data = await authenticated_user()

    old_refresh_token = user_data['refresh_token']
    old_access_token = user_data['access_token']

    response = await refresh_user(client, old_refresh_token)

    assert response.status_code == 200

    data = response.json()

    assert_tokens(data)

    assert old_refresh_token != data['refresh_token']
    assert old_access_token != data['access_token']


@pytest.mark.asyncio
async def test_refresh_invalid_token(client):
    response = await refresh_user(client, "key.broken_refresh.sign")

    assert response.status_code == 401
    assert response.json()["detail"] == "invalid token"


@pytest.mark.asyncio
async def test_refresh_access_instead_refresh_token(client, authenticated_user):
    user_data = await authenticated_user()

    response = await refresh_user(client, user_data['access_token'])

    assert response.status_code == 401
    assert response.json()['detail'] == 'invalid token type'


@pytest.mark.asyncio
async def test_refresh_with_revoked_token(client, authenticated_user):
    user = await authenticated_user()

    await refresh_user(client, user['refresh_token'])

    response = await refresh_user(client, user['refresh_token'])

    assert response.status_code == 403
    assert response.json()['detail'] == 'token is inactive'


@pytest.mark.asyncio
async def test_refresh_unknown_refresh_token(client, db, authenticated_user):
    user = await authenticated_user()

    refresh_token = user['refresh_token']

    await delete_refresh_token_from_db(db, refresh_token)

    response = await refresh_user(client, refresh_token)

    assert response.status_code == 401
    assert response.json()['detail'] == "invalid refresh token"


@pytest.mark.asyncio
async def test_logout_then_refresh(client, authenticated_user):
    user = await authenticated_user()

    await logout_user(client, user['refresh_token'])

    response = await refresh_user(client, user['refresh_token'])

    assert response.status_code == 403
    assert response.json()['detail'] == "token is inactive"


@pytest.mark.asyncio
async def test_refresh_inactive_user(client, authenticated_user):
    user = await authenticated_user(is_active=False)

    response = await refresh_user(client, user['refresh_token'])

    assert response.status_code == 403
    assert response.json()['detail'] == 'account is deleted'


@pytest.mark.asyncio
async def test_refresh_outdated_session_version(client, db, authenticated_user):
    user = await authenticated_user()

    user['user'].session_version += 1
    await db.flush()

    response = await refresh_user(client, user['refresh_token'])

    assert response.status_code == 401
    assert response.json()['detail'] == 'session is no longer valid'

# ---------- LOGOUT ----------
@pytest.mark.asyncio
async def test_logout_success(client, authenticated_user):
    user_data = await authenticated_user()

    response = await logout_user(client, user_data['refresh_token'])
    assert response.status_code == 204


@pytest.mark.asyncio
async def test_logout_twice(client, authenticated_user):
    user_data = await authenticated_user()

    await logout_user(client, user_data['refresh_token'])

    response = await logout_user(client, user_data['refresh_token'])

    assert response.status_code == 403
    assert response.json()['detail'] == 'token is inactive'


@pytest.mark.asyncio
async def test_logout_invalid_token(client):
    response = await logout_user(client, 'key.broken_refresh.sign')

    assert response.status_code == 401
    assert response.json()['detail'] == 'invalid token'


@pytest.mark.asyncio
async def test_logout_access_token(client, authenticated_user):
    user_data = await authenticated_user()

    response = await logout_user(client, user_data['access_token'])

    assert response.status_code == 401
    assert response.json()['detail'] == 'invalid token type'


@pytest.mark.asyncio
async def test_logout_unknown_refresh_token(client, db, authenticated_user):
    user_data = await authenticated_user()

    await delete_refresh_token_from_db(db, user_data['refresh_token'])

    response = await logout_user(client, user_data['refresh_token'])

    assert response.status_code == 401
    assert response.json()["detail"] == "invalid refresh token"


# ---------- LOGOUT/ALL ----------
@pytest.mark.asyncio
async def test_logout_all_success(client, authenticated_user):
    user = await authenticated_user()

    sessions = [{
        'access_token': user['access_token'],
        'refresh_token': user['refresh_token']
    }]

    for _ in range(3):
        response = await login_user(client)

        assert response.status_code == 200

        sessions.append(response.json())

    response = await logout_all_user(
        client,
        user['access_token']
    )

    assert response.status_code == 204

    for session in sessions:
        response_refresh = await refresh_user(client, session['refresh_token'])

        assert response_refresh.status_code == 403
        assert response_refresh.json()["detail"] == "token is inactive"

        response_access = await get_users_me(client, session['access_token'])

        assert response_access.status_code == 401
        assert response_access.json()['detail'] == 'session is no longer valid'
        

@pytest.mark.asyncio
async def test_logout_all_invalid_access_token(client):
    response = await logout_all_user(
        client,
        "secret.broken.token"
    )

    assert response.status_code == 401
    assert response.json()['detail'] == 'invalid token'


# ---------- RESET-PASSWORD ----------
@pytest.mark.asyncio
async def test_reset_password_success(
    client,
    db, 
    email_sender_mock,
    authenticated_user
):

    send_mock = email_sender_mock(
        'app.api.auth.send_reset_password_email'
    )
    
    user_data = await authenticated_user()

    user = user_data['user']

    response = await send_reset_password_email(client)

    assert response.status_code == 200
    assert response.json()["detail"] == (
        "Reset email sent. Check your email."
    )

    send_mock.assert_awaited_once()

    email_call = send_mock.await_args.kwargs
    assert email_call["recipient"] == user.email
    assert email_call["user_name"] == user.name

    raw_token = email_call["token"]
    assert isinstance(raw_token, str)
    assert raw_token

    result = await db.execute(
        select(EmailTokenBase).where(
            EmailTokenBase.user_id == user.id,
            EmailTokenBase.purpose == "reset_password",
        )
    )
    token_in_db = result.scalar_one()

    assert token_in_db.token_hash == hash_token(raw_token)
    assert token_in_db.used_at is None
    assert token_in_db.expires_at > token_in_db.created_at


@pytest.mark.asyncio
async def test_reset_password_user_not_found(
    client,
    email_sender_mock
):

    send_mock = email_sender_mock(
        "app.api.auth.send_reset_password_email"
    )

    response = await send_reset_password_email(client)

    assert response.status_code == 404
    send_mock.assert_not_awaited()


@pytest.mark.asyncio
async def test_reset_password_cooldown(
    client,
    email_sender_mock,
    authenticated_user
):

    await authenticated_user()

    send_mock = email_sender_mock(
        "app.api.auth.send_reset_password_email"
    )

    await send_reset_password_email(client)

    response = await send_reset_password_email(client)

    assert response.status_code == 429
    assert response.json()["detail"] == "Please wait before requesting another email"
    send_mock.assert_awaited_once()


# ---------- RESEND-RESET-PASSWORD ----------
@pytest.mark.asyncio
async def test_resend_reset_password_success(
    client,
    db, 
    email_sender_mock,
    authenticated_user
):

    send_mock = email_sender_mock(
        "app.api.auth.send_reset_password_email"
    )

    await authenticated_user()

    await send_reset_password_email(client)

    send_mock.assert_awaited_once()
    token = send_mock.await_args.kwargs["token"]

    token_from_db = await get_email_token_from_db(db, token)

    token_from_db.created_at = datetime.now(timezone.utc) - timedelta(seconds=settings.RESEND_RESET_PASSWORD_COOLDOWN_SECONDS + 1)

    await db.flush()

    response = await resend_send_reset_password_email(client)

    assert response.status_code == 200
    assert response.json()['detail'] == 'Reset email sent. Check your email.'
    assert send_mock.await_count == 2

    assert_resend_email_tokens(send_mock)


# ---------- SET-NEW-PASSWORD ----------
@pytest.mark.asyncio
async def test_set_new_password_success(
    client,
    db,
    email_sender_mock,
    authenticated_user
):

    send_mock = email_sender_mock(
        "app.api.auth.send_reset_password_email"
    )

    user_data = await authenticated_user()
    user = user_data['user']

    await send_reset_password_email(client)

    send_mock.assert_awaited_once()
    reset_token = send_mock.await_args.kwargs["token"]

    new_password = "new_user_password"

    response = await set_new_password(client, reset_token, new_password)

    assert response.status_code == 200
    assert response.json()['detail'] == 'Password successfully changed'

    user_from_db = await get_user_by_email(db, user.email)

    assert verify_password(
        new_password,
        user_from_db.hashed_password,
    )

    assert not verify_password(
        DEFAULT_USER["password"],
        user_from_db.hashed_password,
    )

    result = await db.execute(
        select(RefreshTokenBase)
        .where(RefreshTokenBase.user_id == user.id)
    )

    refresh_tokens = result.scalars().all()

    assert refresh_tokens

    for refresh_token in refresh_tokens:
        assert refresh_token.revoked is True

    response = await get_users_me(client, user_data['access_token'])

    assert response.status_code == 401
    assert response.json()['detail'] == 'session is no longer valid'


@pytest.mark.asyncio
async def test_set_new_password_same_password(
    client,
    db,
    email_sender_mock,
    authenticated_user
):

    send_mock = email_sender_mock(
            "app.api.auth.send_reset_password_email"
    )
    
    user_data = await authenticated_user()
    user = user_data['user']

    await send_reset_password_email(client)

    send_mock.assert_awaited_once()
    token = send_mock.await_args.kwargs["token"]

    response = await set_new_password(client, token, DEFAULT_USER['password'])

    assert response.status_code == 400
    assert response.json()['detail'] == "New password must be different from the current password"

    result = await db.execute(
        select(RefreshTokenBase)
        .where(RefreshTokenBase.user_id == user.id)
    )

    refresh_tokens = result.scalars().all()

    assert refresh_tokens

    for token in refresh_tokens:
        assert token.revoked is False


@pytest.mark.asyncio
async def test_set_new_password_does_not_revoke_other_users_tokens(
    client,
    db,
    email_sender_mock,
    authenticated_user
):
    send_mock = email_sender_mock(
        "app.api.auth.send_reset_password_email"
    )

    user_data_1 = await authenticated_user()
    user_data_2 = await authenticated_user(email='test2@gmail.com', name='Test2')

    user_1 = user_data_1['user']
    user_2 = user_data_2['user']

    await send_reset_password_email(client)

    send_mock.assert_awaited_once()
    reset_token = send_mock.await_args.kwargs["token"]

    response = await set_new_password(client, reset_token, 'new_password')

    assert response.status_code == 200

    result = await db.execute(
        select(RefreshTokenBase)
        .where(RefreshTokenBase.user_id == user_1.id)
    )
    user_1_tokens = result.scalars().all()

    result = await db.execute(
        select(RefreshTokenBase)
        .where(RefreshTokenBase.user_id == user_2.id)
    )
    user_2_tokens = result.scalars().all()

    assert user_1_tokens
    assert user_2_tokens

    for token in user_1_tokens:
        assert token.revoked is True

    for token in user_2_tokens:
        assert token.revoked is False

    response = await get_users_me(client, user_data_1['access_token'])

    assert response.status_code == 401
    assert response.json()['detail'] == 'session is no longer valid'

    response = await get_users_me(client, user_data_2['access_token'])

    assert response.status_code == 200
