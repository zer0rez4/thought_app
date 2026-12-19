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

The frontend is organized into separate pages, stylesheets, and JavaScript modules based on their responsibilities.

### Pages

- `index.html` — Main application page with random public thoughts, authentication dialogs, and thought creation.
- `profile.html` — Personal account page with user information, privacy settings, account management, and personal thought management.
- `thoughts.html` — General thoughts feed with search functionality and pagination.
- `user.html` — User profile page displaying profile information, visibility status, and accessible thoughts.
- `verify-email.html` — Dedicated email verification page with status messages for successful verification and errors.
- `reset-password.html` — Password reset page where users can set a new password using a token received by email.
- `restore-account.html` — Account restoration page for users who want to recover a previously deactivated account.

### Styles

The CSS is split into separate files according to their responsibilities:

| File | Responsibility |
|---|---|
| `css/style.css` | Main stylesheet that imports all other CSS files |
| `css/variables.css` | Global design tokens and CSS custom properties |
| `css/base.css` | Global styles, reset rules, and common elements |
| `css/layout.css` | Header, navigation, and page layout |
| `css/buttons.css` | Shared button styles |
| `css/thoughts.css` | Thought cards, feed, search, and thought management |
| `css/auth.css` | Authentication dialogs and related components |
| `css/profile.css` | Personal profile page and account settings |
| `css/pages.css` | Email verification, password reset, and account restoration pages |
| `css/animations.css` | Modal and backdrop animations |

The interface uses a consistent dark theme with reusable design tokens, interactive states, and responsive layouts.

### JavaScript Modules

- `js/main.js` — Main page logic, random thought loading, author navigation, DOM interactions, and modal management.
- `js/api.js` — Centralized API requests.
- `js/auth.js` — Authentication workflows, including registration, login, email verification requests, password reset requests, and email resending.
- `js/session.js` — Session management, token storage, automatic access token renewal, and authorized requests.
- `js/thoughts.js` — Thought creation and related frontend interactions.
- `js/profile.js` — Personal profile management, account settings, personal thoughts, pagination, editing, and deletion.
- `js/feed.js` — General thoughts feed, search, pagination, and thought rendering.
- `js/user.js` — User profile loading, profile visibility handling, thought rendering, and pagination.
- `js/verify-email.js` — Email verification page logic, including token extraction and verification result handling.
- `js/reset-password.js` — Password reset page logic, including token extraction, password validation, and new password submission.
- `js/restore-account.js` — Account restoration page logic and restoration request handling.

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

`http://127.0.0.1:5500`

Make sure the backend is running before using features that require API communication.

## 🔐 Authentication and Session Management

The frontend implements JWT-based authentication with email verification, session management, and password recovery.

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

The frontend also supports logging out from the current session and terminating all active sessions.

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

### Account Restoration

Users can restore previously deactivated accounts.

1. A user initiates the account restoration process.
2. The backend provides a restoration link.
3. The user opens the dedicated `restore-account.html` page.
4. The frontend extracts the restoration token from the URL.
5. The token is submitted to the backend.
6. The page displays the restoration result.

## 💭 Thought Management

The frontend provides functionality for creating, viewing, editing, and managing thoughts.

### Thought Creation

- Create thoughts through a dedicated modal window.
- Choose whether a thought should be public or private.
- Display a success state after successful creation.

### Personal Thoughts

On the personal profile page, users can:

- View their own thoughts.
- Load additional thoughts using pagination.
- Edit existing thoughts.
- Delete thoughts.
- Change thought visibility between public and private.

### General Feed

The general feed allows authorized users to:

- Browse public thoughts.
- Search for thoughts.
- Navigate through results using pagination.
- Open author profiles directly from thought cards.

### User Profiles

Users can visit other users' profiles and view their publicly available information and thoughts.

Profile visibility is respected by the backend:

- Public profiles display publicly available thoughts.
- Private profiles hide their thoughts from other users.
- Users can still view their own thoughts, including private ones.

## 🔗 Backend Integration

The frontend communicates with the Thoughts API using the Fetch API.

- Public and protected API requests.
- JWT authentication through access tokens.
- Automatic access token renewal.
- Email verification and password recovery workflows.
- Thought creation and management.
- User profile and privacy management.

The backend is responsible for authentication, authorization, data validation, and access control. The frontend handles user interactions and displays API responses.

## 📌 Notes

- No frontend frameworks or build tools are required.
- JavaScript is organized using native ES Modules.
- The application requires a running backend for API-dependent functionality.
- API URL and CORS settings must match the local development environment.
