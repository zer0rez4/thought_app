import {
    registerUser,
    resendEmailVerification,
    loginUser,
    requestPasswordReset,
    resendPasswordReset,
    requestAccountRestore
} from '../js/api.js';


const registerForm = document.getElementById('register-form');
const authForm = document.getElementById('auth-form');

const registerResendButton = document.getElementById('register-resend-email-btn')
const loginResendButton = document.getElementById('login-resend-email-btn')

const registerError = document.getElementById('register-error');
const loginError = document.getElementById('login-error')

const checkEmailWindow = document.querySelector('.check-email')
const resendErrorText = document.getElementById('resend-email-status-text')

const forgotPasswordButton = document.getElementById('forgot-password-btn');
const resetPasswordForm = document.getElementById('reset-password-form');
const resetPasswordRequest = document.querySelector('.reset-password-request');
const resetPasswordSent = document.querySelector('.reset-password-sent');

const resetPasswordError = document.getElementById('reset-password-error');
const resetPasswordResendButton = document.getElementById('reset-password-resend-btn');
const resetPasswordResendStatus = document.getElementById('reset-password-resend-status');
const backToLoginButton = document.getElementById('back-to-login-btn');

const restoreAccountButton = document.getElementById('restore-account-btn');
const restoreAccountSent = document.querySelector('.restore-account-sent');

let pendingResetEmail = '';
let registeredEmail = '';
let pendingVerificationEmail = '';

function validateForm(form) {
    let isValid = true;

    const inputs = form.querySelectorAll('input');

    inputs.forEach(input => {
        const error = input.nextElementSibling;

        if (!input.checkValidity()) {
            isValid = false;
            input.classList.add('invalid');

            if (input.validity.valueMissing) {
                error.textContent = 'Это поле обязательно';
            } else if (input.validity.typeMismatch) {
                error.textContent = 'Некорректный формат';
            } else if (input.validity.tooShort) {
                error.textContent = 'Пароль должен содержать минимум 6 символов';
            }
        } else {
            input.classList.remove('invalid');
            error.textContent = '';
        }
    });

    return isValid;
}


async function resendVerificationEmail(email, statusElement, button) {
    if (!email) {
        statusElement.textContent = 'Email не найден';
        return;
    }

    button.disabled = true;
    statusElement.textContent = 'Отправляем письмо...';
    statusElement.style.color = '#22C55E'

    try {
        const response = await resendEmailVerification(email);
        const responseData = await response.json();

        if (response.status === 409 && responseData.detail === 'email is already verified') {
            statusElement.style.color = '#EF4444'
            statusElement.textContent = 'Аккаунт уже подтвержден';
            return;
        }

        if (response.status === 429 && responseData.detail === 'Please wait before requesting another email') {
            statusElement.style.color = '#EF4444'
            statusElement.textContent = 'Подождите перед повторной отправкой';
            return;
        }

        if (!response.ok) {
            statusElement.style.color = '#EF4444'
            statusElement.textContent = 'Ошибка сервера, попробуйте позже';
            console.error(responseData);
            return;
        }

        statusElement.textContent = 'Письмо отправлено';
        statusElement.style.color = '#22C55E'

    } catch (error) {
        console.error(error);
        statusElement.style.color = '#EF4444'
        statusElement.textContent = 'Не удалось отправить письмо';
    } finally {
        button.disabled = false;
    }
}


registerForm.addEventListener('submit', async event => {
    event.preventDefault();

    const formData = new FormData(registerForm);

    const username = formData.get('username');
    const email = formData.get('email');
    const password = formData.get('password');

    try {
        const response = await registerUser(username, email, password);
    
        const responseData = await response.json();

        if (response.status === 409 && responseData['detail'] === 'User already exists') {
            registerError.textContent = 'Аккаунт с этой почтой уже существует';
            
            return;
        }

        if (!response.ok) {
            registerError.textContent = 'Ошибка сервера, попробуйте позже';

            throw new Error(`Error: ${response.status}\nDetail: ${responseData['detail']}`);
        }

        registerForm.hidden = true;
        checkEmailWindow.hidden = false;
    }
    catch (error) {
        console.error(error.message);
        return;
    }

    registeredEmail = email;
});

authForm.addEventListener('submit', async event => {
    event.preventDefault();

    loginError.textContent = '';
    loginResendButton.hidden = true;
    restoreAccountButton.hidden = true;

    const formData = new FormData(authForm);

    const email = formData.get('email');
    const password = formData.get('password');
    
    try {
        const response = await loginUser(email, password)
        const responseData = await response.json()

        if (response.status === 404 && responseData.detail === 'User does not exist') {
            loginError.textContent = 'Пользователь не зарегистрирован';
            return;
        }
        if (response.status === 401 && responseData.detail === 'password is incorrect') {
            loginError.textContent = 'Неверный пароль';
            forgotPasswordButton.hidden = false;
            return;
        }
        if (response.status === 403 && responseData.detail === 'account is deleted') {
            loginError.textContent = 'Аккаунт удален';
            restoreAccountButton.hidden = false;
            return;
        }
        if (response.status === 403 && responseData.detail === 'email is not verified') {
            loginError.textContent = 'Аккаунт не подтвержден';

            pendingVerificationEmail = email;
            loginResendButton.hidden = false;

            return;
        }
        if (!response.ok) {
            loginError.textContent = 'Ошибка сервера, попробуйте позже';
            return;
        }

        localStorage.setItem('access_token', responseData.access_token);
        localStorage.setItem('refresh_token', responseData.refresh_token);

        document.getElementById('auth-modal').close();

        authForm.reset();
        loginResendButton.hidden = true;
        loginError.textContent = '';

        window.location.reload();
    }
    catch (error) {
        console.error(error.message);
        loginError.textContent = 'Ошибка сервера';
    }
});


[registerForm, authForm].forEach(form => {
    form.addEventListener('input', event => {
        const input = event.target;
        const errorText = input.nextElementSibling;

        if (input.checkValidity()) {
            input.classList.remove('invalid');
            errorText.textContent = '';
        }

        if (form === authForm) {
            restoreAccountButton.hidden = true;
            forgotPasswordButton.hidden = true;
        }

        if (form === authForm && input.id === 'auth-password') {
            loginError.textContent = '';
        }
    });
});

registerResendButton.addEventListener('click', async () => {
    await resendVerificationEmail(
        registeredEmail,
        resendErrorText,
        registerResendButton
    );
});

loginResendButton.addEventListener('click', async () => {
    await resendVerificationEmail(
        pendingVerificationEmail,
        loginError,
        loginResendButton
    );
});

forgotPasswordButton.addEventListener('click', () => {
    authForm.parentElement.hidden = true;
    resetPasswordRequest.hidden = false;

    document.getElementById('reset-password-email').value =
        authForm.querySelector('[name="email"]').value;
});

backToLoginButton.addEventListener('click', () => {
    resetPasswordRequest.hidden = true;
    authForm.parentElement.hidden = false;
});

resetPasswordForm.addEventListener('submit', async event => {
    event.preventDefault();

    resetPasswordError.textContent = '';
    forgotPasswordButton.hidden = true;

    if (!validateForm(resetPasswordForm)) {
        return;
    }

    const email = new FormData(resetPasswordForm).get('email');

    const submitButton = document.getElementById('reset-password-submit-btn');
    submitButton.disabled = true;

    try {
        const response = await requestPasswordReset(email);
        const responseData = await response.json();

        if (!response.ok) {
            if (response.status === 429) {
                resetPasswordError.textContent = 'Подождите перед повторной отправкой письма';
                return;
            }

            resetPasswordError.textContent = 'Не удалось отправить письмо. Попробуйте позже.';
            console.error(responseData);
            return;
        }

        pendingResetEmail = email;

        resetPasswordRequest.hidden = true;
        resetPasswordSent.hidden = false;

    } catch (error) {
        console.error(error);
        resetPasswordError.textContent = 'Ошибка соединения с сервером';
    } finally {
        submitButton.disabled = false;
    }
});


resetPasswordResendButton.addEventListener('click', async () => {
    if (!pendingResetEmail) {
        resetPasswordResendStatus.textContent = 'Email не найден';
        return;
    }

    resetPasswordResendButton.disabled = true;
    resetPasswordResendStatus.textContent = 'Отправляем письмо...';

    try {
        const response = await resendPasswordReset(pendingResetEmail);
        const responseData = await response.json();

        if (response.status === 429) {
            resetPasswordResendStatus.textContent = 'Подождите перед повторной отправкой';
            return;
        }

        if (!response.ok) {
            resetPasswordResendStatus.textContent = 'Не удалось отправить письмо';
            console.error(responseData);
            return;
        }

        resetPasswordResendStatus.textContent = 'Письмо отправлено';

    } catch (error) {
        console.error(error);
        resetPasswordResendStatus.textContent = 'Ошибка соединения с сервером';
    } finally {
        resetPasswordResendButton.disabled = false;
    }
});


restoreAccountButton.addEventListener('click', async () => {
    const email = authForm.querySelector('[name="email"]').value.trim();

    if (!email) {
        loginError.textContent = 'Сначала укажите электронную почту';
        return;
    }

    restoreAccountButton.disabled = true;

    try {
        const response = await requestAccountRestore(email);
        const responseData = await response.json();

        if (!response.ok) {
            if (response.status === 429) {
                loginError.textContent =
                    'Подождите перед повторной отправкой письма';
                return;
            }

            if (response.status === 409) {
                loginError.textContent = 'Аккаунт уже активен';
                restoreAccountButton.hidden = true;
                return;
            }

            loginError.textContent =
                'Не удалось отправить письмо. Попробуйте позже.';

            console.error(responseData);
            return;
        }

        authForm.hidden = true;
        restoreAccountSent.hidden = false;

    } catch (error) {
        console.error(error);
        loginError.textContent = 'Ошибка соединения с сервером';

    } finally {
        restoreAccountButton.disabled = false;
    }
});


restoreAccountSent.querySelector('.close-btn').addEventListener('click', () => {
    document.getElementById('auth-modal').close();
});

