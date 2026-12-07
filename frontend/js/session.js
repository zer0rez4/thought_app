import { refreshTokens } from "./api";

async function updateTokens(refreshToken) {
    try {
        const response = await refreshToken(refreshtoken);

        if (!response.ok) {
            console.error(response.status);
            return false;
        }

        const data = await response.json();

        if (!data.access_token || !data.refresh_token) {
            console.error('Incorrect data', response.status);
            return false;
        }

        localStorage.setItem('access_token', data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);

        return true;
    } catch (error) {
        console.error(error);
        return false;
    }
}

export { updateTokens };
