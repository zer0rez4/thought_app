import pytest

from tests.helpers.data import DEFAULT_USER, DEFAULT_THOUGHT

from tests.helpers.requests import (
    delete_user,
    
    create_thought,
    get_my_thoughts,
    get_thought,
    get_thoughts,
    update_thought,
    delete_thought
)

# ---------- POST THOUGHTS ----------
@pytest.mark.asyncio
async def test_post_thoughts_success(client, authenticated_user):
    user = await authenticated_user()

    response = await create_thought(
        client,
        user['access_token']
    )

    assert response.status_code == 200

    data = response.json()

    assert isinstance(data["id"], int)
    assert data["text"] == DEFAULT_THOUGHT["text"]
    assert data["author"] == DEFAULT_USER["name"]
    assert data["is_public"] == DEFAULT_THOUGHT["is_public"]


@pytest.mark.asyncio
async def test_post_thoughts_with_none_text(client, authenticated_user):
    user = await authenticated_user()

    response = await create_thought(
        client,
        user['access_token'],
        text=None
    )

    assert response.status_code == 422

    msg = response.json()['detail'][0]['msg']

    assert msg == 'Input should be a valid string'


@pytest.mark.asyncio
async def test_post_thoughts_with_none_is_public(client, authenticated_user):
    user = await authenticated_user()

    response = await create_thought(
        client,
        user['access_token'],
        is_public=None
    )

    assert response.status_code == 422

    msg = response.json()['detail'][0]['msg']

    assert msg == 'Input should be a valid boolean'


@pytest.mark.asyncio
async def test_post_thoughts_with_space_text(client, authenticated_user):
    user = await authenticated_user()

    response = await create_thought(
        client,
        user['access_token'],
        text="     "
    )

    assert response.status_code == 422

    msg = response.json()['detail'][0]['msg']

    assert 'Text can not be empty' in msg


# ---------- GET THOUGHTS/RANDOM ----------
@pytest.mark.asyncio
async def test_get_random_thought_success(client, thought_factory, authenticated_user):
    user = await authenticated_user()

    for _ in range(5):
        await thought_factory(
            author_id = user['user'].id
        )

    response = await client.get(
        "/thoughts/random"    
    )

    assert response.status_code == 200

    data = response.json()

    assert isinstance(data["id"], int)
    assert data['is_public'] is True


@pytest.mark.asyncio
async def test_get_random_thought_no_public_thoughts(client, thought_factory, authenticated_user):
    user = await authenticated_user()

    for _ in range(5):
        await thought_factory(
            author_id = user['user'].id,
            is_public = False
        )

    response = await client.get(
        "/thoughts/random"    
    )

    assert response.status_code == 404

    data = response.json()

    assert data['detail'] == 'No available public thoughts'


@pytest.mark.asyncio
async def test_get_random_thought_with_no_thoughts(client):
    response = await client.get(
        "/thoughts/random"    
    )

    assert response.status_code == 404

    data = response.json()

    assert data['detail'] == 'No available public thoughts'


@pytest.mark.asyncio
async def test_get_random_thought_with_deleted_user(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    await thought_factory(author_id = user['user'].id)

    await delete_user(client, user['access_token'])

    response = await client.get("/thoughts/random")

    assert response.status_code == 200

    data = response.json()

    assert data['author'] == 'deleted user'
    assert data["is_public"] is True


@pytest.mark.asyncio
async def test_get_random_thought_with_private_profile(
    client,
    authenticated_user,
    thought_factory
):
    user = await authenticated_user(is_private=True)

    await thought_factory(
        author_id=user['user'].id,
        is_public=True
    )

    response = await client.get("/thoughts/random")

    assert response.status_code == 404

    data = response.json()

    assert data['detail'] == 'No available public thoughts'

# ---------- GET THOUGHTS/MY ----------
@pytest.mark.asyncio
async def test_get_thoughts_my_success(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    for thought_is_public in [True, False]:
        await thought_factory(
            author_id = user['user'].id,
            is_public=thought_is_public
        )

    response = await get_my_thoughts(client, user['access_token'])

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 2

    items = data["items"]

    assert len(items) == 2
    assert {item["is_public"] for item in items} == {True, False}


@pytest.mark.asyncio
async def test_get_thoughts_my_without_thoughts(client, authenticated_user):
    user = await authenticated_user()

    response = await get_my_thoughts(client, user['access_token'])

    assert response.status_code == 200

    data = response.json()

    assert len(data["items"]) == 0
    assert data["total"] == 0


@pytest.mark.asyncio
async def test_get_thoughts_my_no_other_thoughts(client, authenticated_user, thought_factory):
    user_1 = await authenticated_user()
    user_2 = await authenticated_user(email='test2@gmail.com', name='Test2')

    await thought_factory(author_id = user_1['user'].id)
    await thought_factory(author_id = user_2['user'].id)

    response = await get_my_thoughts(client, user_1['access_token'])

    assert response.status_code == 200

    data = response.json()

    assert len(data["items"]) == 1
    assert data["total"] == 1
    assert data["items"][0]["author"] == "Test"


# ---------- GET THOUGHTS/{THOUGHT_ID} ----------
@pytest.mark.asyncio
async def test_get_thoughts_thoughtid_success(client, authenticated_user, thought_factory):
    user_1 = await authenticated_user()
    user_2 = await authenticated_user(email='test2@gmail.com', name='Test2')


    thought = await thought_factory(
        author_id = user_1["user"].id
    )

    response = await get_thought(
        client,
        user_2['access_token'],
        thought_id=thought.id
    )

    assert response.status_code == 200

    data = response.json()

    assert isinstance(data['id'], int)
    assert data['text'] == DEFAULT_THOUGHT['text']
    assert data['author'] == DEFAULT_USER['name']
    assert data['is_public'] is True


@pytest.mark.asyncio
async def test_get_thoughts_thoughtid_wrong_id(client, authenticated_user):
    user = await authenticated_user()

    response = await get_thought(
        client,
        user['access_token'],
        thought_id=9999
    )

    assert response.status_code == 404
    assert response.json()['detail'] == 'thought does not exist'


@pytest.mark.asyncio
@pytest.mark.parametrize(
    'is_private, is_public',
    [
        (False, False),
        (True, True),
        (True, False),
    ],
    ids=[
        'public-profile-private-thought',
        'private-profile-public-thought',
        'private-profile-private-thought',
    ]
)
async def test_get_thought_by_id_access_denied(
    client, 
    authenticated_user,
    user_factory,
    thought_factory,
    is_private,
    is_public
):
    user_1 = await user_factory(is_private=is_private)
    user_2 = await authenticated_user(email='test2@gmail.com', name='Test2')

    thought = await thought_factory(
        author_id=user_1.id,
        is_public=is_public
    )

    response = await get_thought(
        client,
        user_2['access_token'],
        thought_id=thought.id
    )

    assert response.status_code == 403
    assert response.json()['detail'] == 'user has no rights'


@pytest.mark.asyncio
async def test_get_thoughts_thoughtid_private_thought_owner(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    thought = await thought_factory(
        author_id = user['user'].id,
        is_public = False
    )

    response = await get_thought(
        client,
        user['access_token'],
        thought_id=thought.id
    )

    assert response.status_code == 200

    data = response.json()

    assert isinstance(data['id'], int)
    assert data['text'] == DEFAULT_THOUGHT['text']
    assert data['author'] == DEFAULT_USER['name']
    assert data['is_public'] is False


# ---------- GET THOUGHTS ----------
@pytest.mark.asyncio
async def test_get_thoughts_success(client, authenticated_user, thought_factory):
    user_1 = await authenticated_user()
    user_2 = await authenticated_user(email='test2@gmail.com', name='Test2')


    await thought_factory(
        author_id = user_1['user'].id,
        text = '1'
    )

    await thought_factory(
        author_id = user_2['user'].id,
        text = '2'
    )

    response = await get_thoughts(
        client,
        user_1['access_token']
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data['items']) == 2
    assert data['total'] == 2
    assert {item['text'] for item in data['items']} == {'1', '2'}


@pytest.mark.asyncio
async def test_get_thoughts_no_public_thoughts(client, authenticated_user, thought_factory):
    user_1 = await authenticated_user()
    user_2 = await authenticated_user(email='test2@gmail.com', name='Test2')

    for _ in range(3):
        await thought_factory(
            author_id = user_1['user'].id,
            is_public = False
        )

    response = await get_thoughts(
        client,
        user_2['access_token']
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data['items']) == 0
    assert data['total'] == 0


@pytest.mark.asyncio
async def test_get_thoughts_private_thoughts_owner(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    for _ in range(3):
        await thought_factory(
            author_id = user['user'].id,
            is_public = False
        )

    response = await get_thoughts(
        client,
        user['access_token']
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data['items']) == 3
    assert data['total'] == 3

    assert all(item["is_public"] is False for item in data["items"])


@pytest.mark.asyncio
async def test_get_thoughts_no_thoughts(client, authenticated_user):
    user = await authenticated_user()

    response = await get_thoughts(
        client,
        user['access_token']
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data['items']) == 0
    assert data['total'] == 0


@pytest.mark.asyncio
async def test_get_thoughts_excludes_private_profile(client, authenticated_user, thought_factory):
    user_data_1 = await authenticated_user()
    user_data_2 = await authenticated_user(email='Test2@gmail.com', name='test2', is_private=True)

    user_1 = user_data_1['user']
    user_2 = user_data_2['user']

    await thought_factory(user_1.id)
    await thought_factory(user_2.id)

    response = await get_thoughts(
        client,
        user_data_1['access_token']
    )

    assert response.status_code == 200

    data = response.json()

    assert len(data['items']) == 1
    assert data['total'] == 1
    assert data['items'][0]['author_id'] == user_1.id


@pytest.mark.asyncio
async def test_search_thoughts_excludes_private_profile(
    client,
    authenticated_user,
    user_factory,
    thought_factory
):
    user_1 = await user_factory()
    user_2 = await user_factory(
        email='test2@gmail.com',
        name='test2',
        is_private=True
    )
    user_3 = await authenticated_user(
        email='test3@gmail.com',
        name='test3'
    )

    expected_thought = await thought_factory(
        author_id=user_1.id,
        text='search 1',
        is_public=True
    )
    await thought_factory(
        author_id=user_2.id,
        text='search 2',
        is_public=True
    )
    await thought_factory(
        author_id=user_3['user'].id,
        text='abc',
        is_public=True
    )

    response = await get_thoughts(
        client,
        user_3['access_token'],
        search='search'
    )

    assert response.status_code == 200

    data = response.json()
    thoughts = data['items']

    assert data['total'] == 1
    assert data['has_next'] is False
    assert len(thoughts) == 1

    assert thoughts[0]['id'] == expected_thought.id
    assert thoughts[0]['author_id'] == user_1.id
    assert thoughts[0]['text'] == 'search 1'

# ---------- PATCH THOUGHTS/{THOUGHT_ID} ----------
@pytest.mark.asyncio
async def test_patch_thought_change_text_success(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    thought = await thought_factory(author_id = user['user'].id)

    response = await update_thought(
        client,
        user['access_token'],
        thought_id=thought.id,
        text='New test text'
    )

    assert response.status_code == 200

    data = response.json()

    assert data["text"] == "New test text"
    assert data["id"] == thought.id


@pytest.mark.asyncio
async def test_patch_thought_change_is_public_success(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    thought = await thought_factory(author_id = user['user'].id)

    response = await update_thought(
        client,
        user['access_token'],
        thought_id=thought.id,
        is_public=False
    )

    assert response.status_code == 200

    data = response.json()

    assert data["is_public"] is False
    assert data["id"] == thought.id


@pytest.mark.asyncio
async def test_patch_thought_empty_text(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    thought = await thought_factory(author_id = user['user'].id)

    response = await update_thought(
        client,
        user['access_token'],
        thought_id=thought.id,
        text="     "
    )

    assert response.status_code == 422

    data = response.json()

    assert 'Text can not be empty' in data['detail'][0]['msg']


@pytest.mark.asyncio
async def test_patch_thought_another_user(client, authenticated_user, thought_factory):
    user_1 = await authenticated_user()
    user_2 = await authenticated_user(email='test2@gmail.com', name='Test2')

    thought = await thought_factory(author_id = user_1['user'].id)

    response = await update_thought(
        client,
        user_2['access_token'],
        thought_id=thought.id,
        text='New test text'
    )

    assert response.status_code == 403
    assert response.json()['detail'] == "user has no rights"


@pytest.mark.asyncio
async def test_patch_thought_with_none_params(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    thought = await thought_factory(author_id = user['user'].id)

    response = await update_thought(
        client,
        user['access_token'],
        thought_id=thought.id,
        text=None,
        is_public=None
    )

    assert response.status_code == 200

    data = response.json()

    assert data['text'] == DEFAULT_THOUGHT["text"]
    assert data['is_public'] == DEFAULT_THOUGHT["is_public"]


# ---------- DELETE THOUGHTS/{THOUGHT_ID} ----------
@pytest.mark.asyncio
async def test_delete_thought_success(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    thought = await thought_factory(author_id = user['user'].id)

    response = await delete_thought(
        client,
        user['access_token'],
        thought_id=thought.id
    )

    assert response.status_code == 204

    response = await get_thought(
        client,
        user['access_token'],
        thought_id=thought.id
    )

    assert response.status_code == 404

    data = response.json()

    assert data['detail'] == 'thought does not exist'


@pytest.mark.asyncio
async def test_delete_thought_twice(client, authenticated_user, thought_factory):
    user = await authenticated_user()

    thought = await thought_factory(author_id = user['user'].id)

    await delete_thought(
        client,
        user['access_token'],
        thought_id=thought.id
    )

    response = await delete_thought(
        client,
        user['access_token'],
        thought_id=thought.id
    )

    assert response.status_code == 404
    assert response.json()['detail'] == 'thought does not exist'


@pytest.mark.asyncio
async def test_delete_thought_another_user(client, authenticated_user, thought_factory):
    user_1 = await authenticated_user()
    user_2 = await authenticated_user(email='test2@gmail.com', name='Test2')

    thought = await thought_factory(author_id = user_1['user'].id)

    response = await delete_thought(
        client,
        user_2['access_token'],
        thought_id=thought.id
    )

    assert response.status_code == 403
    assert response.json()['detail'] == 'user has no rights'