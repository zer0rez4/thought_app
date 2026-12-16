import { setNewPassword } from './api.js';

// =======================
// DOM ELEMENTS
// =======================

const form = document.getElementById('new-password-form');

const passwordInput = document.getElementById('new-password');
const passwordConfirmInput = document.getElementById('new-password-confirm');

const passwordError = passwordInput.nextElementSibling;
const passwordConfirmError = passwordConfirmInput.nextElementSibling;

const formError = document.getElementById('new-password-error');

const title = document.getElementById('reset-password-title');
const message = document.getElementById('reset-password-message');
const icon = document.getElementById('reset-password-icon');

const submitButton = document.getElementById('new-password-submit');
const homeLink = document.getElementById('reset-password-link');

// =======================
// TOKEN
// =======================

const params = new URLSearchParams(window.location.search);
const token = params.get('token');

if (!token) {
    showResult(
        'Ошибка',
        'Ссылка для сброса пароля недействительна или не содержит токен.',
        '❌'
    );
}

// =======================
// RESULT
// =======================

function showResult(resultTitle, resultMessage, resultIcon) {
    title.textContent = resultTitle;
    message.textContent = resultMessage;
    icon.textContent = resultIcon;

    form.hidden = true;
    homeLink.hidden = false;
}

// =======================
// VALIDATION
// =======================

form.addEventListener('submit', async event => {
    event.preventDefault();

    formError.textContent = '';
    passwordError.textContent = '';
    passwordConfirmError.textContent = '';

    passwordConfirmError.style.color = '#EF4444';

    if (!passwordInput.checkValidity()) {
        passwordError.textContent = 'Пароль должен содержать минимум 6 символов';
        return;
    }

    if (passwordInput.value !== passwordConfirmInput.value) {
        passwordConfirmError.textContent = 'Пароли не совпадают';
        return;
    }

    if (!token) {
        return;
    }

    submitButton.disabled = true;

    try {
        const response = await setNewPassword(
            token,
            passwordInput.value
        );

        const responseData = await response.json();

        if (response.status === 400 || response.status === 401) {
            showResult(
                'Ссылка недействительна',
                'Срок действия ссылки истёк или она уже была использована. Запросите новое письмо.',
                '❌'
            );
            return;
        }

        if (!response.ok) {
            formError.textContent = 'Не удалось изменить пароль. Попробуйте позже.';
            console.error(responseData);
            return;
        }

        showResult(
            'Пароль изменён',
            'Теперь вы можете войти в свой аккаунт с новым паролем.',
            '✅'
        );

    } catch (error) {
        console.error(error);
        formError.textContent = 'Ошибка соединения с сервером';
    } finally {
        submitButton.disabled = false;
    }
});