import { authorizedFetch } from "./session.js";


async function loadProfile() {
    try {
        const response = await authorizedFetch(
            'http://127.0.0.1:8000/users/me'
        );

        if (!response.ok) {
            return;
        }

        const user = await response.json();

        document.getElementById('profile-username').textContent = user.name;
        document.getElementById('profile-email').textContent = user.email;
    } catch (error) {
        console.error(error);
    }
}

await loadProfile();