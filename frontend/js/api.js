export const API_URL = 'https://thoughts-backend-wl43.onrender.com';


function getAuthHeaders() {
    const token = localStorage.getItem('access_token');

    const headers = {
        'Content-Type': 'application/json'
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
}


async function refreshTokens(refreshToken) {
    const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            refresh_token: refreshToken
        })
    });

    return response;
}


async function registerUser(name, email, password) {
    const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: email,
            password: password,
            name: name
        })
    });

    return response;
}

async function resendEmailVerification(email) {
    const response = await fetch(`${API_URL}/auth/resend-verification`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: email
        })
    });

    return response;
}

async function loginUser(email, password) {
    const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: email,
            password: password
        })
    });
    
    return response;
}


async function requestPasswordReset(email) {
    const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: email
        })
    });

    return response;
}


async function resendPasswordReset(email) {
    const response = await fetch(`${API_URL}/auth/resend-reset-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: email
        })
    });

    return response;
}


async function setNewPassword(token, newPassword) {
    const response = await fetch(`${API_URL}/auth/set-new-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            token: token,
            new_password: newPassword
        })
    });

    return response;
}


async function requestAccountRestore(email) {
    const response = await fetch(`${API_URL}/users/restore`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email: email
        })
    });

    return response;
}


async function confirmAccountRestore(token) {
    const response = await fetch(
        `${API_URL}/users/restore?token=${encodeURIComponent(token)}`
    );

    return response;
}

export {
    registerUser,
    resendEmailVerification,
    loginUser,
    refreshTokens,
    requestPasswordReset,
    resendPasswordReset,
    setNewPassword,
    requestAccountRestore,
    confirmAccountRestore
};