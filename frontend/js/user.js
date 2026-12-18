
import { authorizedFetch } from './session.js';

// =======================
// CONFIG
// =======================

const API_URL = 'http://127.0.0.1:8000';
const PAGE_SIZE = 20;


// =======================
// DOM ELEMENTS
// =======================

const accountButton = document.getElementById('account-btn');

const userName = document.getElementById('user-name');
const userVisibility = document.getElementById('user-visibility');

const userThoughtsSection = document.querySelector('.user-thoughts');
const userThoughtsList = document.getElementById('user-thoughts-list');

const thoughtsLoading = document.getElementById('user-thoughts-loading');
const thoughtsError = document.getElementById('user-thoughts-error');
const thoughtsEmpty = document.getElementById('user-thoughts-empty');

const loadMoreButton = document.getElementById(
    'user-thoughts-load-more-btn'
);


// =======================
// STATE
// =======================

const params = new URLSearchParams(window.location.search);
const userId = Number(params.get('id'));

let currentUserId = null;

let thoughtsOffset = 0;
let hasNextThoughts = false;
let isLoading = false;


// =======================
// VALIDATION
// =======================

function validateUserId() {
    return Number.isInteger(userId) && userId > 0;
}


// =======================
// AUTHORIZATION
// =======================

async function checkAuthorization() {
    try {
        const response = await authorizedFetch(
            `${API_URL}/users/me`
        );

        if (!response.ok) {
            window.location.href = './index.html';
            return false;
        }

        const currentUser = await response.json();

        currentUserId = currentUser.id;

        return true;

    } catch (error) {
        console.error('Authorization error:', error);

        window.location.href = './index.html';
        return false;
    }
}


// =======================
// USER PROFILE
// =======================

async function getUserProfile(offset = 0) {
    const queryParams = new URLSearchParams({
        limit: PAGE_SIZE,
        offset: offset
    });

    const response = await authorizedFetch(
        `${API_URL}/users/${userId}?${queryParams}`
    );

    if (!response.ok) {
        throw new Error(`Failed to load user profile: ${response.status}`);
    }

    return await response.json();
}


function renderUserProfile(profile) {
    userName.textContent = profile.name;

    userVisibility.textContent = profile.is_private
        ? 'Приватный профиль'
        : 'Публичный профиль';

    const isOwnProfile = currentUserId === userId;

    if (profile.is_private && !isOwnProfile) {
        userThoughtsSection.hidden = true;
        return false;
    }

    userThoughtsSection.hidden = false;

    return true;
}


// =======================
// THOUGHTS
// =======================

function renderThought(thought) {
    const thoughtCard = document.createElement('article');
    thoughtCard.classList.add('thought-card');

    const thoughtText = document.createElement('p');
    thoughtText.classList.add('thought-card-text');
    thoughtText.textContent = thought.text;

    let thoughtAuthor;

    if (thought.author === 'deleted user') {
        thoughtAuthor = document.createElement('p');
        thoughtAuthor.textContent = 'Удалённый пользователь';

    } else if (thought.author_id == null) {
        thoughtAuthor = document.createElement('p');
        thoughtAuthor.textContent = thought.author;

    } else {
        thoughtAuthor = document.createElement('a');

        thoughtAuthor.classList.add('thought-card-author');
        thoughtAuthor.textContent = thought.author;

        if (thought.author_id === currentUserId) {
            thoughtAuthor.href = './profile.html';
        } else {
            thoughtAuthor.href = `./user.html?id=${thought.author_id}`;
        }
    }

    thoughtAuthor.classList.add('thought-card-author');

    thoughtCard.append(thoughtText, thoughtAuthor);

    userThoughtsList.append(thoughtCard);
}


function renderThoughts(thoughts, append = false) {
    if (!append) {
        userThoughtsList.replaceChildren();
    }

    thoughts.forEach(thought => {
        renderThought(thought);
    });
}


async function loadUserThoughts(offset = 0, append = false) {
    if (isLoading) {
        return;
    }

    isLoading = true;

    thoughtsLoading.hidden = false;
    thoughtsError.hidden = true;
    thoughtsEmpty.hidden = true;

    loadMoreButton.disabled = true;

    if (!append) {
        loadMoreButton.hidden = true;
    }

    try {
        const profile = await getUserProfile(offset);

        const canViewThoughts = renderUserProfile(profile);

        if (!canViewThoughts) {
            return;
        }

        const thoughts = profile.thoughts;

        renderThoughts(thoughts.items, append);

        thoughtsOffset = thoughts.offset + thoughts.items.length;
        hasNextThoughts = thoughts.has_next;

        thoughtsEmpty.hidden = thoughts.total !== 0;

        loadMoreButton.hidden = !hasNextThoughts;

    } catch (error) {
        console.error('Thoughts loading error:', error);

        thoughtsError.textContent = offset === 0
            ? 'Не удалось загрузить профиль. Попробуйте позже.'
            : 'Не удалось загрузить следующие мысли. Попробуйте ещё раз.';

        thoughtsError.hidden = false;

        loadMoreButton.hidden = !append || !hasNextThoughts;

    } finally {
        thoughtsLoading.hidden = true;
        loadMoreButton.disabled = false;

        isLoading = false;
    }
}


// =======================
// EVENT LISTENERS
// =======================

accountButton.addEventListener('click', () => {
    window.location.href = './profile.html';
});


loadMoreButton.addEventListener('click', async () => {
    if (!hasNextThoughts || isLoading) {
        return;
    }

    await loadUserThoughts(thoughtsOffset, true);
});


// =======================
// INITIALIZATION
// =======================

async function init() {
    if (!validateUserId()) {
        window.location.href = './index.html';
        return;
    }

    const isAuthorized = await checkAuthorization();

    if (!isAuthorized) {
        return;
    }

    await loadUserThoughts();
}

init();
