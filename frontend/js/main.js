import './auth.js'
import './thoughts.js';
import { authorizedFetch } from './session.js';

// =======================
// DOM ELEMENTS
// =======================

const startPage = document.querySelector('.start-page');
const thoughtPage = document.querySelector('.thought-page');

const startButton = document.getElementById('start-btn');
const thoughtButton = document.getElementById('thought-btn');

const accountButton = document.getElementById('account-btn');

const searchButton = document.getElementById('thought-search-btn');
const createButton = document.getElementById('thought-create-btn');

const thoughtText = document.getElementById('thought-text');
const thoughtAuthor = document.getElementById('author-name');

const registerWrapper = document.querySelector('.register');
const authWrapper = document.querySelector('.authorisation');

const authDialog = document.getElementById('auth-modal');
const authCloseButtons = document.querySelectorAll('#auth-modal .close-btn');
const changeAuthButton = document.querySelectorAll('.change-auth-btn');

const createThoughtDialog = document.getElementById('thought-create-modal');
const thoughtCloseButton = document.querySelector('#thought-create-modal .close-btn');

const resetPasswordRequest = document.querySelector('.reset-password-request');
const resetPasswordSent = document.querySelector('.reset-password-sent');
const checkEmailWindow = document.querySelector('.check-email');

const restoreAccountSent = document.querySelector('.restore-account-sent');

let pendingUserProfileId = null;

function resetAuthModal() {
    authWrapper.hidden = false;
    registerWrapper.hidden = true;

    resetPasswordRequest.hidden = true;
    resetPasswordSent.hidden = true;
    checkEmailWindow.hidden = true;

    restoreAccountSent.hidden = true
}

// ======================
// ACCOUNT BUTTON
// ======================

accountButton.addEventListener('click', async () => {
    accountButton.disabled = true;

    try {
        const response = await authorizedFetch(
            'http://127.0.0.1:8000/users/me'
        );

        if (response.ok) {
            window.location.href = './profile.html';
            return;
        }

        if (response.status === 401) {
            resetAuthModal();
            authDialog.showModal();
            return;
        }

        if (response.status === 404) {
            resetAuthModal();

            authWrapper.hidden = true;
            registerWrapper.hidden = false;

            authDialog.showModal();
            return;
        }

        console.error(response.status);
    } catch (error) {
        console.error(error)
    } finally {
        accountButton.disabled = false;
    }
});


// =======================
// RANDOM THOUGHT
// =======================

async function getRandomThought() {
    const thought = {
        'text': '',
        'author': '',
        'author_id': null
    };
    
    try {
        const response = await fetch('http://127.0.0.1:8000/thoughts/random', {
            method: 'GET'
        });

        const responseData = await response.json();

        if (response.status === 404) {
            console.warn(responseData['detail']);
           
            thought.text = 'Сейчас доступных мыслей нет, но Вы можете добавить свои';
            thought.author = 'Админ THOUGHTS';

            return thought;

        } else if (!response.ok) {
            throw new Error(`Error: ${response.status}\nDetail: ${responseData['detail']}`);
        }

        thought.text = responseData['text'];
        thought.author = responseData['author'];
        thought.author_id = responseData['author_id'];

        return thought;
    }
    catch (error) {
        console.error(error.message);

        thought.text = 'Ошибка сервера, попробуйте позже';
        thought.author = 'Злой сервер';

        return thought;
    }
}

async function displayRadomThought() {
    const thought = await getRandomThought();

    thoughtText.textContent = '"' + thought.text + '"';
    thoughtAuthor.replaceChildren();

    thoughtAuthor.append('- ');

    if (thought.author === 'deleted user') {
        thoughtAuthor.append('Удалённый пользователь');

    } else if (thought.author_id === null) {
        thoughtAuthor.append(thought.author);

    } else {
        const authorLink = document.createElement('a');

        authorLink.href = `./user.html?id=${thought.author_id}`;
        authorLink.textContent = thought.author;

        authorLink.addEventListener('click', async (event) => {
            event.preventDefault();

            pendingUserProfileId = thought.author_id;

            try {
                const response = await authorizedFetch(
                    'http://127.0.0.1:8000/users/me'
                );

                if (response.ok) {
                    window.location.href = authorLink.href;
                    return;
                }

                if (response.status === 401) {
                    resetAuthModal();
                    authDialog.showModal();
                    return;
                }

                console.error(response.status);

            } catch (error) {
                console.error(error);
            }
        });

        thoughtAuthor.append(authorLink);
    }
}

startButton.addEventListener('click', () => {
    startPage.hidden = true;
    thoughtPage.hidden = false;

    displayRadomThought();
});

thoughtButton.addEventListener('click', () => {
    displayRadomThought();
});


// =======================
// SEARCH BUTTON
// =======================
searchButton.addEventListener('click', async() => {
    searchButton.disabled = true;

    try {
        const response = await authorizedFetch(
            'http://127.0.0.1:8000/users/me'
        );

        if (response.ok) {
            window.location.href = './thoughts.html';
            return;
        }

        if (response.status === 401) {
            resetAuthModal();
            authDialog.showModal();
            return;
        }

        if (response.status === 404) {
            resetAuthModal();

            authWrapper.hidden = true;
            registerWrapper.hidden = false;

            authDialog.showModal();
            return;
        }

        console.error(response.status);
    } catch (error) {
        console.error(error)
    } finally {
        searchButton.disabled = false;
    }
});


// =======================
// CREATE BUTTON
// =======================
createButton.addEventListener('click', async () => {
    const response = await authorizedFetch(
        'http://127.0.0.1:8000/users/me'
    );

    if (!response.ok) {
        if (registerWrapper.hidden === true && authWrapper.hidden === true) {
            authWrapper.hidden = false;
        }

        authDialog.showModal();
        return;
    }

    createThoughtDialog.showModal();
})

thoughtCloseButton.addEventListener('click', () => {
    createThoughtDialog.close();
});

// =======================
// AUTH MODAL
// =======================

changeAuthButton.forEach(button => {
    button.addEventListener('click', () => {
        registerWrapper.hidden = !registerWrapper.hidden;
        authWrapper.hidden = !authWrapper.hidden;    
    })
})

authCloseButtons.forEach(button => {
    button.addEventListener('click', () => {
        authDialog.close();
    })
})


