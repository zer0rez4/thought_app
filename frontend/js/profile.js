import {
    authorizedFetch,
    logout,
    logoutAll,
    clearSession
} from './session.js';

import {
    requestPasswordReset,
    resendPasswordReset
} from './api.js';

const thoughtsList = document.getElementById('my-thoughts-list');
const thoughtsCount = document.getElementById('thoughts-count');
const thoughtsEmpty = document.getElementById('thoughts-empty');
const thoughtsError = document.getElementById('thoughts-error');
const loadMoreThoughtsBtn = document.getElementById('load-more-thoughts-btn');

const THOUGHTS_LIMIT = 10;

const thoughtEditModal = document.getElementById('thought-edit-modal');
const thoughtEditForm = document.getElementById('thought-edit-form');
const thoughtEditText = document.getElementById('edit-thought-text');
const thoughtEditError = document.getElementById('thought-edit-error');
const thoughtEditSubmitBtn = document.getElementById('thought-edit-submit-btn');

const logoutBtn = document.getElementById('logout-btn');
const logoutAllBtn = document.getElementById('logout-all-btn');

const deleteAccountBtn = document.getElementById('delete-account-btn');

const changePasswordBtn = document.getElementById('change-password-btn');

const changePasswordModal = document.getElementById('change-password-modal');
const changePasswordMessage = document.getElementById('change-password-message');
const changePasswordStatus = document.getElementById('change-password-status');

const changePasswordResendBtn = document.getElementById('change-password-resend-btn');
const changePasswordCloseBtn = changePasswordModal.querySelector('.close-btn');

const changeUserBtn = document.getElementById('change-user-btn');

const changeUserModal = document.getElementById('change-user-modal');
const changeUserForm = document.getElementById('change-user-form');
const changeUserName = document.getElementById('change-user-name');
const changeUserPrivate = document.getElementById('change-user-private');
const changeUserStatus = document.getElementById('change-user-status');
const changeUserSubmitBtn = document.getElementById('change-user-submit-btn');
const changeUserCloseBtn = document.getElementById('change-user-close-btn');

let thoughtsOffset = 0;
let hasNextThoughts = false;
let totalThoughts = 0;

let editingThought = null;
let editingThoughtTextElement = null;
let profileEmail = '';
let profileIsPrivate = false;


function renderThought(thought) {
    const thoughtCard = document.createElement('article');
    thoughtCard.classList.add('thought-card');
    thoughtCard.dataset.id = thought.id;

    const thoughtMenuWrapper = document.createElement('div');
    thoughtMenuWrapper.classList.add('thought-menu-wrapper');

    const thoughtMenuBtn = document.createElement('button');
    thoughtMenuBtn.classList.add('thought-menu-btn');
    thoughtMenuBtn.type = 'button';
    thoughtMenuBtn.textContent = '•••';

    const thoughtMenu = document.createElement('div');
    thoughtMenu.classList.add('thought-menu');
    thoughtMenu.hidden = true;

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.classList.add('thought-menu-item');
    editBtn.textContent = 'Изменить';

    editBtn.addEventListener('click', event => {
        event.stopPropagation();

        editingThought = thought;
        editingThoughtTextElement = thoughtText;

        thoughtEditText.value = thought.text;
        thoughtEditError.textContent = '';

        thoughtMenu.hidden = true;
        thoughtEditModal.showModal();
    });

    const visibilityBtn = document.createElement('button');
    visibilityBtn.type = 'button';
    visibilityBtn.classList.add('thought-menu-item');
    visibilityBtn.textContent = thought.is_public
        ? 'Скрыть'
        : 'Сделать публичной';

    visibilityBtn.addEventListener('click', async event => {
        event.stopPropagation();

        const newVisibility = !thought.is_public;

        visibilityBtn.disabled = true;

        try {
            const response = await authorizedFetch(
                `http://127.0.0.1:8000/thoughts/${thought.id}`,
                {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        is_public: newVisibility
                    })
                }
            );

            if (!response.ok) {
                throw new Error(`Ошибка изменения видимости: ${response.status}`);
            }

            const updatedThought = await response.json();

            thought.is_public = updatedThought.is_public;

            visibilityBtn.textContent = thought.is_public
                ? 'Скрыть'
                : 'Сделать публичной';

            thoughtVisibility.textContent = thought.is_public
                ? 'Публичная'
                : 'Приватная';

            thoughtMenu.hidden = true;

        } catch (error) {
            console.error(error);
            thoughtsError.textContent =
                'Не удалось изменить видимость мысли. Попробуйте позже.';
        } finally {
            visibilityBtn.disabled = false;
        }
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.classList.add('thought-menu-item', 'delete-thought-btn');
    deleteBtn.textContent = 'Удалить';

    deleteBtn.addEventListener('click', async event => {
        event.stopPropagation();

        const confirmed = confirm('Вы действительно хотите удалить эту мысль?');

        if (!confirmed) return;

        deleteBtn.disabled = true;

        try {
            const response = await authorizedFetch(
                `http://127.0.0.1:8000/thoughts/${thought.id}`,
                {
                    method: 'DELETE'
                }
            );

            if (!response.ok) {
                throw new Error(`Ошибка удаления мысли: ${response.status}`);
            }

            thoughtCard.remove();

            totalThoughts -= 1;
            thoughtsCount.textContent = `Всего: ${totalThoughts}`;

            thoughtsOffset = Math.max(0, thoughtsOffset - 1);
            hasNextThoughts = thoughtsOffset < totalThoughts;
            loadMoreThoughtsBtn.hidden = !hasNextThoughts;

            thoughtsEmpty.hidden = totalThoughts !== 0;

        } catch (error) {
            console.error(error);
            thoughtsError.textContent = 'Не удалось удалить мысль. Попробуйте позже.';
        } finally {
            deleteBtn.disabled = false;
        }
    });

    thoughtMenu.append(editBtn, visibilityBtn, deleteBtn);

    thoughtMenuWrapper.append(thoughtMenuBtn, thoughtMenu);

    thoughtMenuBtn.addEventListener('click', event => {
        event.stopPropagation();

        const isOpen = !thoughtMenu.hidden;

        document.querySelectorAll('.thought-menu').forEach(menu => {
            menu.hidden = true;
        });

        thoughtMenu.hidden = isOpen;
    });

    const thoughtText = document.createElement('p');
    thoughtText.classList.add('thought-card-text');
    thoughtText.textContent = thought.text;

    const thoughtInfo = document.createElement('div');
    thoughtInfo.classList.add('thought-card-info');

    const thoughtVisibility = document.createElement('span');
    thoughtVisibility.textContent = thought.is_public
        ? 'Публичная'
        : 'Приватная';

    thoughtInfo.append(thoughtVisibility, thoughtMenuWrapper);

    thoughtCard.append(
        thoughtText,
        thoughtInfo
    );

    thoughtsList.append(thoughtCard);
}


async function loadMyThoughts() {
    try {
        loadMoreThoughtsBtn.disabled = true;
        thoughtsError.textContent = '';

        const response = await authorizedFetch(
            `http://127.0.0.1:8000/thoughts/my?limit=${THOUGHTS_LIMIT}&offset=${thoughtsOffset}`
        );

        if (!response.ok) {
            throw new Error(`Ошибка загрузки мыслей: ${response.status}`);
        }

        const data = await response.json();

        data.items.forEach(thought => {
            renderThought(thought);
        });

        totalThoughts = data.total;
        thoughtsCount.textContent = `Всего: ${totalThoughts}`;  
        thoughtsEmpty.hidden = data.total !== 0;

        thoughtsOffset += data.items.length;
        hasNextThoughts = data.has_next;

        loadMoreThoughtsBtn.hidden = !hasNextThoughts;

    } catch (error) {
        console.error(error);
        thoughtsError.textContent =
            'Не удалось загрузить мысли. Попробуйте позже.';
    } finally {
        loadMoreThoughtsBtn.disabled = false;
    }
}


loadMoreThoughtsBtn.addEventListener('click', loadMyThoughts);


document.addEventListener('click', () => {
    document.querySelectorAll('.thought-menu').forEach(menu => {
        menu.hidden = true;
    });
});


async function loadProfile() {
    try {
        const response = await authorizedFetch(
            'http://127.0.0.1:8000/users/me'
        );

        if (!response.ok) {
            return;
        }

        const user = await response.json();

        document.getElementById('profile-username').textContent = user.name;

        document.getElementById('profile-visibility').textContent = user.is_private ? 'Приватный профиль' : 'Публичный профиль';

        profileEmail = user.email;
        profileIsPrivate = user.is_private;

        await loadMyThoughts();

    } catch (error) {
        console.error(error);
    }
}

thoughtEditForm.addEventListener('submit', async event => {
    event.preventDefault();

    const newText = thoughtEditText.value.trim();

    if (!newText) {
        thoughtEditError.textContent = 'Текст мысли не может быть пустым.';
        return;
    }

    thoughtEditSubmitBtn.disabled = true;
    thoughtEditError.textContent = '';

    try {
        const response = await authorizedFetch(
            `http://127.0.0.1:8000/thoughts/${editingThought.id}`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: newText,
                    is_public: editingThought.is_public
                })
            }
        );

        if (!response.ok) {
            throw new Error(`Ошибка редактирования: ${response.status}`);
        }

        const updatedThought = await response.json();

        editingThought.text = updatedThought.text;

        editingThoughtTextElement.textContent = updatedThought.text;

        thoughtEditModal.close();

    } catch (error) {
        console.error(error);
        thoughtEditError.textContent =
            'Не удалось сохранить изменения. Попробуйте позже.';
    } finally {
        thoughtEditSubmitBtn.disabled = false;
    }
});

thoughtEditModal.querySelector('.close-btn').addEventListener('click', () => {
    thoughtEditModal.close();
});


logoutBtn.addEventListener('click', async () => {
    const confirmed = confirm(
        'Вы действительно хотите выйти из аккаунта?'
    );

    if (!confirmed) return;

    try {
        const response = await logout();

        if (!response || response.ok) {
            window.location.href = 'index.html';
            return;
        }

        alert('Не удалось выйти из аккаунта.');
    } catch (error) {
        console.error(error);
        alert('Ошибка соединения с сервером.');
    }
});


logoutAllBtn.addEventListener('click', async () => {
    const confirmed = confirm(
        'Вы действительно хотите выйти со всех устройств?'
    );

    if (!confirmed) return;

    try {
        const response = await logoutAll();

        if (response.ok) {
            window.location.href = 'index.html';
            return;
        }

        alert('Не удалось завершить все сессии.');
    } catch (error) {
        console.error(error);
        alert('Ошибка соединения с сервером.');
    }
});


deleteAccountBtn.addEventListener('click', async () => {
    const confirmed = confirm(
        'Вы действительно хотите удалить аккаунт? Это действие приведёт к деактивации вашего аккаунта.'
    );

    if (!confirmed) return;

    deleteAccountBtn.disabled = true;

    try {
        const response = await authorizedFetch(
            'http://127.0.0.1:8000/users/me',
            {
                method: 'DELETE'
            }
        );

        if (!response.ok) {
            throw new Error(`Ошибка удаления аккаунта: ${response.status}`);
        }

        clearSession();
        window.location.href = 'index.html';

    } catch (error) {
        console.error(error);
        alert('Не удалось удалить аккаунт. Попробуйте позже.');
    } finally {
        deleteAccountBtn.disabled = false;
    }
});


// =======================
// PASSWORD RESET
// =======================

async function sendPasswordResetEmail(isResend = false) {

    const button = isResend
        ? changePasswordResendBtn
        : changePasswordBtn;

    if (!profileEmail) {
        changePasswordStatus.textContent = 'Не удалось получить email пользователя';
        changePasswordStatus.classList.add('error');
        return;
    }

    button.disabled = true;

    changePasswordStatus.textContent = 'Отправляем письмо...';
    changePasswordStatus.classList.remove('error', 'success');

    try {
        const response = isResend
            ? await resendPasswordReset(profileEmail)
            : await requestPasswordReset(profileEmail);

        const responseData = await response.json();

        if (response.status === 429) {
            changePasswordStatus.textContent =
                'Подождите перед повторной отправкой письма';

            changePasswordStatus.classList.add('error');
            return;
        }

        if (!response.ok) {
            changePasswordStatus.textContent =
                'Не удалось отправить письмо. Попробуйте позже.';

            changePasswordStatus.classList.add('error');

            console.error(responseData);
            return;
        }

        changePasswordStatus.textContent =
            `Письмо отправлено на ${profileEmail}. Проверьте почту.`;

        changePasswordStatus.classList.add('success');

    } catch (error) {
        console.error(error);

        changePasswordStatus.textContent =
            'Ошибка соединения с сервером';

        changePasswordStatus.classList.add('error');

    } finally {
        button.disabled = false;
    }
}


changePasswordBtn.addEventListener('click', async () => {

    changePasswordStatus.textContent = '';
    changePasswordStatus.classList.remove('error', 'success');

    changePasswordMessage.textContent =
        'На вашу почту будет отправлена ссылка для смены пароля.';

    changePasswordModal.showModal();

    await sendPasswordResetEmail();
});


changePasswordResendBtn.addEventListener('click', async () => {
    await sendPasswordResetEmail(true);
});


changePasswordCloseBtn.addEventListener('click', () => {
    changePasswordModal.close();
});


// =======================
// CHANGE USER PROFILE
// =======================

changeUserBtn.addEventListener('click', () => {

    const currentName = document.getElementById('profile-username').textContent;

    changeUserName.value = currentName;
    changeUserPrivate.checked = profileIsPrivate;

    changeUserStatus.textContent = '';
    changeUserStatus.classList.remove('error', 'success');

    changeUserModal.showModal();
});


changeUserForm.addEventListener('submit', async event => {
    event.preventDefault();

    const newName = changeUserName.value.trim();
    const isPrivate = changeUserPrivate.checked;

    if (!newName) {
        changeUserStatus.textContent =
            'Имя пользователя не может быть пустым.';

        changeUserStatus.classList.add('error');
        return;
    }

    changeUserSubmitBtn.disabled = true;

    changeUserStatus.textContent = 'Сохраняем изменения...';
    changeUserStatus.classList.remove('error', 'success');

    try {
        const response = await authorizedFetch(
            'http://127.0.0.1:8000/users/me',
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    new_name: newName,
                    is_private: isPrivate
                })
            }
        );

        const responseData = await response.json();

        if (!response.ok) {
            changeUserStatus.textContent =
                typeof responseData.detail === 'string'
                    ? responseData.detail
                    : 'Не удалось изменить профиль.';

            changeUserStatus.classList.add('error');
            return;
        }

        document.getElementById('profile-username').textContent = responseData.name;

        document.getElementById('profile-visibility').textContent =
            responseData.is_private
                ? 'Приватный профиль'
                : 'Публичный профиль';

        profileIsPrivate = responseData.is_private;

        changeUserStatus.textContent = 'Изменения сохранены.';
        changeUserStatus.classList.add('success');

    } catch (error) {
        console.error(error);

        changeUserStatus.textContent =
            'Ошибка соединения с сервером. Попробуйте позже.';

        changeUserStatus.classList.add('error');

    } finally {
        changeUserSubmitBtn.disabled = false;
    }
});


changeUserCloseBtn.addEventListener('click', () => {
    changeUserModal.close();
});

await loadProfile();
