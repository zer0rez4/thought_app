# Thoughts Frontend

A lightweight frontend for the Thoughts API, built with HTML, CSS, and vanilla JavaScript using native ES Modules.

## 🛠️ Technology Stack

| Technology | Usage |
|---|---|
| HTML5 | Semantic markup and page structure |
| CSS3 | Custom styling, responsive layouts, and UI components |
| Vanilla JavaScript | Application logic and DOM manipulation |
| ES Modules | Modular code organization |
| Fetch API | Communication with the backend |
| LocalStorage | Client-side storage of authentication tokens |
| HTML Dialog API | Modal windows for authentication and thought management |

## 🏗️ Architecture

The frontend is organized into separate pages and JavaScript modules based on their responsibilities.

### Pages

- `index.html` — Main application page with random public thoughts, authentication dialogs, and thought creation.
- `profile.html` — User profile with account information and personal thought management.
- `verify-email.html` — Dedicated email verification page with status messages for successful verification and errors.
- `reset-password.html` — Dedicated password reset page where users can set a new password using a token received by email.

### Styles

- `css/style.css` — Global styles, page layouts, modal windows, forms, buttons, and responsive components.

The interface uses a consistent dark theme with reusable design tokens, interactive states, and custom-styled forms.

### JavaScript Modules

- `js/main.js` — Main page logic, DOM interactions, authentication state handling, and modal management.
- `js/api.js` — Centralized API requests for authentication and password management.
- `js/auth.js` — Authentication workflows, including registration, login, email verification requests, password reset requests, and email resending.
- `js/session.js` — Session management, token storage, automatic access token renewal, and authorized requests.
- `js/thoughts.js` — Thought creation and related frontend interactions.
- `js/profile.js` — Profile data loading, personal thoughts, pagination, editing, and deletion.
- `js/verify-email.js` — Email verification page logic, including token extraction and verification result handling.
- `js/reset-password.js` — Password reset page logic, including token extraction, password validation, and new password submission.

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

The frontend implements JWT-based authentication with email verification and password recovery.

### Registration and Email Verification

1. A user registers through `POST /auth/register`.
2. The backend sends an email verification link.
3. The user opens the dedicated `verify-email.html` page.
4. The frontend extracts the verification token from the URL.
5. The token is submitted to the backend for verification.
6. The page displays the verification result.

Users can also request another verification email if necessary.

### Login and Session Management

1. A user logs in through `POST /auth/login`.
2. The backend returns access and refresh tokens.
3. Tokens are stored in `localStorage`.
4. The access token is attached to protected requests.
5. When an access token expires, the frontend attempts to refresh the session using the refresh token.

The `session.js` module centralizes authorized requests and handles token renewal. It also prevents multiple simultaneous refresh requests from being executed unnecessarily.

### Password Reset

The frontend implements a complete password recovery workflow.

1. A user requests a password reset by entering their email address.
2. The backend sends a password reset link.
3. The user opens the dedicated `reset-password.html` page.
4. The frontend extracts the reset token from the URL.
5. The user enters and confirms a new password.
6. The frontend validates the input and submits the new password to the backend.
7. The page displays the result of the operation.

Users can also request another password reset email.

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

API requests are centralized in `api.js`, while authenticated requests are handled through `session.js`.

Authentication is required for protected operations, while public thoughts can be accessed without signing in.

For backend setup, API endpoints, and testing instructions, see the [Backend README](../backend/README.md).