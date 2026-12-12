import { authorizedFetch } from "./session.js";

const thoughtsList = document.getElementById('my-thoughts-list');
const thoughtsCount = document.getElementById('thoughts-count');
const thoughtsEmpty = document.getElementById('thoughts-empty');
const thoughtsError = document.getElementById('thoughts-error');
const loadMoreThoughtsBtn = document.getElementById('load-more-thoughts-btn');

const THOUGHTS_LIMIT = 10;

let thoughtsOffset = 0;
let hasNextThoughts = false;


function renderThought(thought) {
    const thoughtCard = document.createElement('article');
    thoughtCard.classList.add('thought-card');

    const thoughtText = document.createElement('p');
    thoughtText.classList.add('thought-card-text');
    thoughtText.textContent = thought.text;

    const thoughtInfo = document.createElement('div');
    thoughtInfo.classList.add('thought-card-info');

    const thoughtVisibility = document.createElement('span');
    thoughtVisibility.textContent = thought.is_public ? 'Публичная' : 'Приватная';

    thoughtInfo.append(thoughtVisibility);
    thoughtCard.append(thoughtText, thoughtInfo);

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

        thoughtsCount.textContent = `Всего: ${data.total}`;
        thoughtsEmpty.hidden = data.total !== 0;

        thoughtsOffset += data.items.length;
        hasNextThoughts = data.has_next;

        loadMoreThoughtsBtn.hidden = !hasNextThoughts;

    } catch (error) {
        console.error(error);
        thoughtsError.textContent = 'Не удалось загрузить мысли. Попробуйте позже.';
    } finally {
        loadMoreThoughtsBtn.disabled = false;
    }
}

loadMoreThoughtsBtn.addEventListener('click', loadMyThoughts);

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
        document.getElementById('profile-email').textContent = user.email;

        await loadMyThoughts();

    } catch (error) {
        console.error(error);
    }
}

await loadProfile();