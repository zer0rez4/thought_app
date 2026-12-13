import { authorizedFetch } from "./session.js";

const thoughtsList = document.getElementById('my-thoughts-list');
const thoughtsCount = document.getElementById('thoughts-count');
const thoughtsEmpty = document.getElementById('thoughts-empty');
const thoughtsError = document.getElementById('thoughts-error');
const loadMoreThoughtsBtn = document.getElementById('load-more-thoughts-btn');

const THOUGHTS_LIMIT = 10;

let thoughtsOffset = 0;
let hasNextThoughts = false;
let totalThoughts = 0;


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

    const visibilityBtn = document.createElement('button');
    visibilityBtn.type = 'button';
    visibilityBtn.classList.add('thought-menu-item');
    visibilityBtn.textContent = thought.is_public
        ? 'Скрыть'
        : 'Сделать публичной';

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
        document.getElementById('profile-email').textContent = user.email;

        await loadMyThoughts();

    } catch (error) {
        console.error(error);
    }
}


await loadProfile();
