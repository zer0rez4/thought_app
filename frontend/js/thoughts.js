import { authorizedFetch } from './session.js';
import { API_URL } from './api.js';


const thoughtCreateForm = document.getElementById('thought-create-form');
const thoughtCreateError = document.getElementById('thought-create-error');
const thoughtCreateInfo = document.querySelector('.created-thought-info');
const createdThoughtCloseBtn = document.getElementById('created-thought-close-btn');
const thoughtCreateDialog = document.getElementById('thought-create-modal');


thoughtCreateForm.addEventListener('submit', async event => {
    event.preventDefault();

    const formData = new FormData(thoughtCreateForm);

    const thoughtText = formData.get('thought-text');
    const isPrivate = document.getElementById('thought-is-private').checked;

    const thoughtData = {
        text: thoughtText,
        is_public: !isPrivate
    };

    try {
        const response = await authorizedFetch(
            `${API_URL}/thoughts`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(thoughtData)
            }
        );

        if (response.ok) {
            thoughtCreateForm.hidden = true;
            thoughtCreateInfo.hidden = false;
            return;
        }

        if (!response.ok) {
            thoughtCreateError.textContent = 'Ошибка сервера, попробуйте позже';

            const responseData = await response.json();

            throw new Error(`Error: ${response.status}\nDetail: ${responseData['detail']}`);
        }
    } catch (error) {
        console.error(error.message);
        return;
    }
})

createdThoughtCloseBtn.addEventListener('click', () => {
    thoughtCreateDialog.close();

    thoughtCreateForm.hidden = false;
    thoughtCreateInfo.hidden = true;
    thoughtCreateForm.reset();
});


