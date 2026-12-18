
import { authorizedFetch } from './session.js';

// =======================
// CONFIG
// =======================

const API_URL = 'http://127.0.0.1:8000';
const PAGE_SIZE = 20;
const SEARCH_DELAY = 450;

// =======================
// DOM ELEMENTS
// =======================

const accountButton = document.getElementById('account-btn');

const searchForm = document.getElementById('thought-search-form');
const searchInput = document.getElementById('thought-search-input');
const searchClearButton = document.getElementById('thought-search-clear-btn');

const thoughtsList = document.getElementById('thoughts-feed-list');
const loadMoreButton = document.getElementById('feed-load-more-btn');

const feedLoading = document.getElementById('feed-loading');
const feedError = document.getElementById('feed-error');
const feedEmpty = document.getElementById('feed-empty');

// =======================
// STATE
// =======================

let offset = 0;
let total = 0;
let hasNext = false;

let searchQuery = '';

let isLoading = false;
let requestId = 0;

let searchTimeout = null;

// =======================
// AUTHORIZATION
// =======================

async function checkAuthorization() {
    try {
        const response = await authorizedFetch(`${API_URL}/users/me`);

        if (!response.ok) {
            window.location.href = './index.html';
            return false;
        }

        return true;

    } catch (error) {
        console.error(error);

        feedError.textContent = 'Не удалось проверить авторизацию.';
        feedError.hidden = false;

        return false;
    }
}

// =======================
// ACCOUNT BUTTON
// =======================

accountButton.addEventListener('click', async () => {
    accountButton.disabled = true;

    try {
        const response = await authorizedFetch(`${API_URL}/users/me`);

        if (response.ok) {
            window.location.href = './profile.html';
            return;
        }

        window.location.href = './index.html';

    } catch (error) {
        console.error(error);
    } finally {
        accountButton.disabled = false;
    }
});

// =======================
// RENDER THOUGHT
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
        thoughtAuthor.href = `./user.html?id=${thought.author_id}`;
        thoughtAuthor.textContent = thought.author;
    }

    thoughtAuthor.classList.add('thought-card-author');

    thoughtCard.append(thoughtText, thoughtAuthor);

    thoughtsList.append(thoughtCard);
}

// =======================
// LOAD THOUGHTS
// =======================

async function loadThoughts(reset = false) {
    if (isLoading) {
        return;
    }

    if (!reset && !hasNext) {
        return;
    }

    if (reset) {
        offset = 0;
        total = 0;
        hasNext = false;
    }

    isLoading = true;

    const currentRequestId = ++requestId;
    const requestedOffset = offset;

    feedLoading.hidden = false;
    feedError.hidden = true;
    feedEmpty.hidden = true;
    loadMoreButton.hidden = true;

    if (reset) {
        thoughtsList.replaceChildren();
    }

    try {
        const params = new URLSearchParams({
            limit: String(PAGE_SIZE),
            offset: String(requestedOffset)
        });

        if (searchQuery) {
            params.set('search', searchQuery);
        }

        const response = await authorizedFetch(
            `${API_URL}/thoughts?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error(`Ошибка загрузки ленты: ${response.status}`);
        }

        const data = await response.json();

        // Игнорируем устаревший ответ
        if (currentRequestId !== requestId) {
            return;
        }

        data.items.forEach(thought => {
            renderThought(thought);
        });

        total = data.total;
        offset = requestedOffset + data.items.length;
        hasNext = data.has_next;

        feedEmpty.hidden = data.items.length > 0 || offset > 0;
        loadMoreButton.hidden = !hasNext;

    } catch (error) {
        if (currentRequestId !== requestId) {
            return;
        }

        console.error(error);

        feedError.textContent =
            'Не удалось загрузить ленту. Попробуйте позже.';

        feedError.hidden = false;

    } finally {
        if (currentRequestId === requestId) {
            isLoading = false;
            feedLoading.hidden = true;
        }
    }
}

// =======================
// SEARCH
// =======================

function updateClearButton() {
    searchClearButton.hidden = searchInput.value.length === 0;
}

function applySearch() {
    clearTimeout(searchTimeout);

    searchQuery = searchInput.value.trim();

    loadThoughts(true);
}

searchInput.addEventListener('input', () => {
    updateClearButton();

    clearTimeout(searchTimeout);

    searchTimeout = setTimeout(() => {
        applySearch();
    }, SEARCH_DELAY);
});

searchForm.addEventListener('submit', event => {
    event.preventDefault();

    applySearch();
});

searchClearButton.addEventListener('click', () => {
    clearTimeout(searchTimeout);

    searchInput.value = '';
    updateClearButton();

    searchQuery = '';

    loadThoughts(true);
});

// =======================
// LOAD MORE
// =======================

loadMoreButton.addEventListener('click', () => {
    loadThoughts();
});

// =======================
// INIT
// =======================

const isAuthorized = await checkAuthorization();

if (isAuthorized) {
    await loadThoughts(true);
}
