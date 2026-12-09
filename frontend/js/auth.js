import { 
    registerUser, 
    resendEmailVerification,
    loginUser
 } from '../js/api.js';


const registerForm = document.getElementById('register-form');
const authForm = document.getElementById('auth-form');

const registerResendButton = document.getElementById('register-resend-email-btn')
const loginResendButton = document.getElementById('login-resend-email-btn')

const registerError = document.getElementById('register-error');
const loginError = document.getElementById('login-error')

const checkEmailWindow = document.querySelector('.check-email')
const resendErrorText = document.getElementById('resend-email-status-text')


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
            return;
        }
        if (response.status === 403 && responseData.detail === 'account is deleted') {
            loginError.textContent = 'Аккаунт удален';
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
        loginResendEmailButton.hidden = true;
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
    });
})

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