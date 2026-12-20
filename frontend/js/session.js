import { refreshTokens } from './api.js';
import { API_URL } from './api.js';

// =======================
// TOKEN MANAGEMENT
// =======================

async function updateTokens(refreshToken) {
    const response = await refreshTokens(refreshToken);

    if (response.status === 401 || response.status === 403) {
        return false;
    }

    if (!response.ok) {
        throw new Error(`Refresh error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.access_token || !data.refresh_token) {
        throw new Error('Invalid token response');
    }

    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);

    return true;
}

function clearSession() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
}


async function logout() {
    const refreshToken = localStorage.getItem('refresh_token');

    if (!refreshToken) {
        clearSession();
        return null;
    }

    const response = await fetch(
        `${API_URL}/auth/logout`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                refresh_token: refreshToken
            })
        }
    );

    if (response.ok || response.status === 401 || response.status === 403) {
        clearSession();
    }

    return response;
}


async function logoutAll() {
    const response = await authorizedFetch(
        `${API_URL}/auth/logout/all`,
        {
            method: 'POST'
        }
    );

    if (response.ok) {
        clearSession();
    }

    return response;
}

// =======================
// AUTHORIZED FETCH
// =======================

let refreshPromise = null;

async function authorizedFetch(url, options = {}) {
    const accessToken = localStorage.getItem('access_token');

    async function sendRequest(token) {
        const headers = new Headers(options.headers);

        if (token) {
            headers.set('Authorization', `Bearer ${token}`);
        }

        return fetch(url, {
            ...options,
            headers
        });
    }

    const response = await sendRequest(accessToken);

    if (response.status !== 401) {
        return response;
    }

    const currentAccessToken = localStorage.getItem('access_token');

    if (currentAccessToken && currentAccessToken !== accessToken) {
        return sendRequest(currentAccessToken);
    }

    const refreshToken = localStorage.getItem('refresh_token');

    if (!refreshToken) {
        clearSession();
        return response;
    }

    if (!refreshPromise) {
        refreshPromise = updateTokens(refreshToken)
            .finally(() => {
                refreshPromise = null;
            });
    }

    let updated;

    try {
        updated = await refreshPromise;
    } catch (error) {
        console.error('Не удалось обновить сессию:', error);
        throw error;
    }

    if (!updated) {
        clearSession();
        return response;
    }

    const newAccessToken = localStorage.getItem('access_token');

    return sendRequest(newAccessToken);
}

export {
    updateTokens,
    authorizedFetch,
    clearSession,
    logout,
    logoutAll
};
