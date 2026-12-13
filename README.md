# Thoughts API

<h1 align="center">Thoughts</h1>

<p align="center">
  A full-stack application for creating, managing, and sharing personal and public thoughts.
</p>

<p align="center">
  <a href="https://www.python.org/">
    <img src="https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white" alt="Python 3.12">
  </a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript">
    <img src="https://img.shields.io/badge/Frontend-Vanilla%20JS-F7DF1E?logo=javascript&logoColor=black" alt="Vanilla JavaScript">
  </a>
  <a href="https://fastapi.tiangolo.com/">
    <img src="https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white" alt="FastAPI">
  </a>
  <a href="https://www.sqlalchemy.org/">
    <img src="https://img.shields.io/badge/SQLAlchemy-ORM-D71F00" alt="SQLAlchemy">
  </a>
  <a href="https://www.postgresql.org/">
    <img src="https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL">
  </a>
  <a href="https://docs.pydantic.dev/">
    <img src="https://img.shields.io/badge/Pydantic-v2-E92063?logo=pydantic&logoColor=white" alt="Pydantic v2">
  </a>
  <a href="https://www.docker.com/">
    <img src="https://img.shields.io/badge/Docker-Containerization-2496ED?logo=docker&logoColor=white" alt="Docker">
  </a>
  <a href="https://alembic.sqlalchemy.org/">
    <img src="https://img.shields.io/badge/Alembic-Migrations-6BAA75" alt="Alembic">
  </a>
  <a href="https://docs.pytest.org/">
    <img src="https://img.shields.io/badge/Pytest-Testing-0A9EDC?logo=pytest&logoColor=white" alt="Pytest">
  </a>
</p>

## Overview

Thoughts is a full-stack application that allows users to create, manage, and share their thoughts.

The project consists of a REST API built with FastAPI and a frontend developed using HTML, CSS, and vanilla JavaScript.

Users can create personal thoughts, choose their visibility, explore random public thoughts, and manage their content through a personal profile.

## Features

### Authentication and Accounts
- User registration and login.
- Email verification.
- JWT-based authentication with access and refresh tokens.
- Automatic access token renewal and refresh token rotation.
- Session management and logout.
- Password recovery.
- User profile.

### Thoughts Management
- Create, edit, and delete thoughts.
- Public and private thought visibility.
- View personal thoughts in the profile.
- Paginated loading of personal thoughts.
- Explore random public thoughts.

### Backend
- RESTful API built with FastAPI.
- Asynchronous database operations.
- Data validation and serialization with Pydantic.
- Password hashing and token validation.
- User-level access control.
- Database migrations with Alembic.

### Testing
- Automated backend tests using Pytest, pytest-asyncio, and HTTPX.

## Tech Stack

| Technology | Purpose |
|---|---|
| Python 3.12 | Programming language |
| FastAPI | REST API and dependency injection |
| SQLAlchemy | Asynchronous ORM and database access |
| PostgreSQL | Relational database |
| Pydantic | Data validation and serialization |
| Alembic | Database migrations |
| Pytest | Automated testing |
| HTML / CSS | Frontend structure and styling |
| Vanilla JavaScript | Frontend logic and API communication |
| Docker Compose | Containerized development environment |

## Architecture

```text
Frontend (HTML, CSS, JavaScript)
              |
              v
          FastAPI
              |
              v
         API Routers
              |
              v
        Service Layer
              |
              v
      Async SQLAlchemy
              |
              v
         PostgreSQL
```

The application separates HTTP handling, business logic, data validation, and database operations into distinct layers.

The frontend communicates with the backend through HTTP requests and uses JWT-based authentication to access protected endpoints.

## Project Structure

```text
thought_app/
├── backend/
│   ├── app/
│   ├── alembic/
│   ├── tests/
│   ├── Dockerfile
│   ├── alembic.ini
│   └── requirements.txt
├── frontend/
│   ├── css/
│   ├── js/
│   ├── index.html
│   └── profile.html
├── compose.yaml
├── .env.example
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Git
- Docker Desktop with Docker Compose, or Docker Engine with the Compose plugin

### 1. Clone the repository

```bash
git clone https://github.com/zer0rez4/thought_app.git
cd thought_app
```

### 2. Configure environment variables

Create a `.env` file from the example:

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS**

```bash
cp .env.example .env
```

Fill in the required environment variables before starting the application.

### 3. Start the application

```bash
docker compose up --build
```

The API will be available at:

- API: http://localhost:8000
- Interactive API documentation: http://localhost:8000/docs

### 4. Run the Frontend

The frontend is served separately from the backend.

From the project root, run:

```bash
python -m http.server 5500 --directory frontend
```

Then open:

http://127.0.0.1:5500

### 5. Stop the application

```bash
docker compose down
```

Docker volumes preserve database data when containers are stopped or recreated.

To also remove the database volume:

```bash
docker compose down -v
```

**Warning:** `docker compose down -v` deletes the database volume and its stored data.

## Testing

The backend includes an automated test suite built with Pytest, pytest-asyncio, and HTTPX.

For test setup and execution instructions, see [`backend/README.md`](backend/README.md).

## Documentation

- [Backend documentation](backend/README.md) — backend architecture, API endpoints, database, and testing.
- [Frontend documentation](frontend/README.md) — frontend structure, modules, and local setup.

## Project Status

The project is under active development.