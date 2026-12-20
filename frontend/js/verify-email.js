import { API_URL } from "./api.js";


const verifyEmailIcon = document.getElementById('verify-email-icon');
const verifyEmailTitle = document.getElementById('verify-email-title');
const verifyEmailMessage = document.getElementById('verify-email-message');
const verifyEmailLink = document.getElementById('verify-email-link');


function showResult({ icon, title, message, linkText }) {
    verifyEmailIcon.textContent = icon;
    verifyEmailTitle.textContent = title;
    verifyEmailMessage.textContent = message;

    verifyEmailLink.hidden = false;
    verifyEmailLink.textContent = linkText;
}


async function verifyEmail() {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (!token) {
        showResult({
            icon: '!',
            title: 'Отсутствует токен',
            message: 'В ссылке подтверждения не найден токен. Проверьте письмо.',
            linkText: 'На главную'
        });
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/auth/verify-email?token=${encodeURIComponent(token)}`
        );

        const data = await response.json();

        if (response.ok) {
            showResult({
                icon: '✓',
                title: 'Email подтверждён!',
                message: 'Ваш адрес электронной почты успешно подтверждён. Теперь вы можете войти в аккаунт.',
                linkText: 'Перейти ко входу'
            });

            verifyEmailLink.href = './index.html';
            return;
        }

        if (response.status === 409) {
            showResult({
                icon: '✓',
                title: 'Email уже подтверждён',
                message: 'Этот адрес электронной почты уже был подтверждён ранее.',
                linkText: 'Перейти ко входу'
            });
            return;
        }

        if (response.status === 403) {
            showResult({
                icon: '!',
                title: 'Ссылка устарела',
                message: 'Срок действия ссылки подтверждения истёк. Запросите новое письмо.',
                linkText: 'На главную'
            });
            return;
        }

        if (response.status === 400) {
            showResult({
                icon: '!',
                title: 'Недействительная ссылка',
                message: 'Ссылка подтверждения недействительна или уже была использована.',
                linkText: 'На главную'
            });
            return;
        }

        throw new Error(`Verification failed: ${response.status}`);

    } catch (error) {
        console.error(error);

        showResult({
            icon: '!',
            title: 'Ошибка соединения',
            message: 'Не удалось связаться с сервером. Попробуйте открыть ссылку позже.',
            linkText: 'На главную'
        });
    }
}


verifyEmail();