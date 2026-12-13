# Thoughts Frontend

A lightweight frontend for the Thoughts API, built with HTML, CSS, and vanilla JavaScript using native ES Modules.

## 🛠️ Technology Stack

| Technology | Usage |
|---|---|
| HTML5 | Semantic markup and page structure |
| CSS3 | Custom styling and responsive layouts |
| Vanilla JavaScript | Application logic and DOM manipulation |
| ES Modules | Modular code organization |
| Fetch API | Communication with the backend |
| LocalStorage | Client-side storage of authentication tokens |
| HTML Dialog API | Modal windows for authentication and thought management |

## 🏗️ Architecture

The frontend is organized into modules based on their responsibilities.

### Pages

- `index.html` — Main application page with random public thoughts and authentication dialogs.
- `profile.html` — User profile with account information and personal thoughts.

### Styles

- `css/style.css` — Global styles, page layouts, modal windows, and component styling.

### JavaScript Modules

- `js/main.js` — Main page logic, DOM interactions, and authentication state handling.
- `js/auth.js` — Authentication workflows, including registration, login, and email verification.
- `js/session.js` — Session management, token storage, automatic access token renewal, and authorized requests.
- `js/thoughts.js` — Thought creation and related frontend interactions.
- `js/profile.js` — Profile data loading, personal thoughts, pagination, and thought management.

The frontend uses native JavaScript modules without additional frameworks or build tools.

## 🚀 How to Run

Since the project uses ES Modules, it cannot be opened directly through the `file://` protocol. A local HTTP server is required.

### Option 1: VS Code Live Server

1. Open the `frontend` directory in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and select **Open with Live Server**.

### Option 2: Python HTTP Server

Run the following command from the project root:

```bash
python -m http.server 5500 --directory frontend
```

Then open:

http://127.0.0.1:5500

Make sure the backend is running before using features that require API communication.

## 🔐 Authentication and Session Management

The frontend implements JWT-based authentication.

The authentication flow consists of the following steps:

1. A user registers through `POST /auth/register`.
2. The backend sends an email verification link.
3. The user verifies their email address.
4. The user logs in and receives access and refresh tokens.
5. Tokens are stored in `localStorage`.
6. The access token is attached to protected requests.
7. When an access token expires, the frontend attempts to refresh the session using the refresh token.

The `session.js` module centralizes authorized requests and handles token renewal. It also prevents multiple simultaneous refresh requests from being executed unnecessarily.

## 💭 Thought Management

Authenticated users can manage their personal thoughts through the profile page.

Implemented functionality includes:

- Creating thoughts with public or private visibility.
- Viewing personal thoughts.
- Loading thoughts in paginated batches.
- Editing existing thoughts.
- Deleting thoughts.

The main page also allows users to explore random public thoughts.

## 📡 Backend Communication

The frontend communicates with the FastAPI backend through HTTP requests using the native Fetch API.

Authentication is required for protected operations, while public thoughts can be accessed without signing in.

For backend setup, API endpoints, and testing instructions, see the [Backend README](../backend/README.md).