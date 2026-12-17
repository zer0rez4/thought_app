import { confirmAccountRestore } from './api.js';

// =======================
// DOM ELEMENTS
// =======================

const restoreAccountIcon = document.getElementById('restore-account-icon');
const restoreAccountTitle = document.getElementById('restore-account-title');
const restoreAccountMessage = document.getElementById('restore-account-message');
const restoreAccountLink = document.getElementById('restore-account-link');


function showResult({ icon, title, message, linkText }) {
    restoreAccountIcon.textContent = icon;
    restoreAccountTitle.textContent = title;
    restoreAccountMessage.textContent = message;

    restoreAccountLink.hidden = false;
    restoreAccountLink.textContent = linkText;
}


// =======================
// RESTORE ACCOUNT
// =======================

async function restoreAccount() {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (!token) {
        showResult({
            icon: '!',
            title: 'Отсутствует токен',
            message: 'В ссылке восстановления не найден токен. Проверьте письмо.',
            linkText: 'На главную'
        });
        return;
    }

    try {
        const response = await confirmAccountRestore(token);
        const data = await response.json();

        if (response.ok) {
            showResult({
                icon: '✓',
                title: 'Аккаунт восстановлен!',
                message: 'Ваш аккаунт успешно восстановлен. Теперь вы можете войти в него.',
                linkText: 'Перейти ко входу'
            });

            restoreAccountLink.href = './index.html';
            return;
        }

        if (response.status === 403) {
            showResult({
                icon: '!',
                title: 'Ссылка устарела',
                message: 'Срок действия ссылки для восстановления истёк. Запросите новое письмо.',
                linkText: 'На главную'
            });
            return;
        }

        if (response.status === 400) {
            showResult({
                icon: '!',
                title: 'Недействительная ссылка',
                message: 'Ссылка восстановления недействительна или уже была использована.',
                linkText: 'На главную'
            });
            return;
        }

        throw new Error(`Account restoration failed: ${response.status}`);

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


restoreAccount();
