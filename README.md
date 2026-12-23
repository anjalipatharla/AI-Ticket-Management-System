# AI Ticket Management System

A full-stack, role-based customer support and ticket management application built with **Django REST Framework, MySQL, React, and Vite**. The backend supports complaint-to-ticket workflows, SLA monitoring, escalation, ticket conversations, audit logging, analytics, and Google Gemini-assisted support. The React frontend provides role-specific customer, agent, and administrator interfaces.

> **Project status:** This README describes functionality present in the repository. Features that are still being integrated or planned are identified as such.

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture and Project Structure](#architecture-and-project-structure)
- [Prerequisites](#prerequisites)
- [Backend Setup](#backend-setup)
- [Frontend Setup](#frontend-setup)
- [Docker Development Setup](#docker-development-setup)
- [Continuous Integration](#continuous-integration)
- [Environment Variables](#environment-variables)
- [Application Roles and Access Control](#application-roles-and-access-control)
- [Implemented API Endpoints](#implemented-api-endpoints)
- [AI Integration and Reliability](#ai-integration-and-reliability)
- [SLA Monitoring and Escalation](#sla-monitoring-and-escalation)
- [Testing](#testing)
- [Security Notes and Limitations](#security-notes-and-limitations)
- [Planned Work](#planned-work)

## Features

### Authentication and Account Management

- Customer registration and login using username/email and password.
- JWT access and refresh token authentication.
- Refresh-token logout using token blacklisting.
- Automatic access-token refresh in the frontend API utility.
- Authenticated profile retrieval and updates.
- Password reset flow by email.
- Google OAuth ID-token login and authenticated account linking.
- Role-based access for CUSTOMER, AGENT, and ADMIN accounts.
- Admin-only agent and customer listing, profile editing, and activation/deactivation.
- Deactivated accounts are prevented from authenticating; their existing outstanding tokens are blacklisted by the account status workflow.

### Customer Support Workflow

- Customers can submit complaints and track their own complaints and tickets.
- Gemini can suggest complaint category, priority, sentiment, and a short summary.
- Agents can review pending complaints and convert them into tickets.
- A complaint can be converted only once.
- Ticket numbers use category prefixes and a year/unique-ID format.
- Ticket priorities: LOW, MEDIUM, HIGH, CRITICAL.
- Ticket statuses: OPEN, IN_PROGRESS, RESOLVED, CLOSED.
- Ticket assignment, status/priority updates, and ticket history.
- Role- and ownership-based access to tickets and conversations.
- Customers and authorized support staff can exchange ticket messages.

### SLA and Escalation

- Configurable response and resolution targets by ticket priority.
- Response and resolution deadlines and status tracking.
- First-response tracking.
- Multi-level escalation records for applicable SLA breaches.
- A Django management command checks deadlines and creates escalation records.

### Knowledge Base and FAQs

- Knowledge categories and articles.
- Draft and published article states.
- FAQ creation and publishing workflows.
- View-count tracking.
- Customer access to published knowledge content.

### AI Reply Suggestions

- Authorized agents and administrators can request a suggested response using ticket details and recent conversation history.
- AI drafts are returned for human review; they are not automatically sent or saved as ticket messages.
- Prompt instructions discourage invented facts, unsupported claims, and unconfirmed promises.

### Audit Logging and Analytics

- Audit records for important complaint, ticket, assignment, response, AI-assist, and knowledge-publishing events.
- Admin-only audit-log retrieval.
- Analytics APIs for dashboard summaries, tickets, agent performance, SLA data, and trends.

### Frontend

- React application using React Router.
- Separate customer, agent, and administrator areas.
- Customer pages for dashboard, tickets, complaints, ticket details, knowledge base, FAQs, and article details.
- Agent pages for dashboard, pending complaints, and assigned tickets.
- Administrator dashboard.
- Admin management page components for agents and customers.
- Shared API utility with JWT authorization, refresh-token handling, and retry of the original request after refresh.

> The agent/customer management page components and their backend APIs are present. Confirm their route and sidebar integration in the current frontend before treating the complete management navigation flow as finished.

## Technology Stack

| Area | Technology |
|---|---|
| Backend language | Python |
| Backend framework | Django 5.2 |
| API framework | Django REST Framework |
| Database | MySQL |
| Authentication | Simple JWT |
| Frontend | React 19 |
| Frontend tooling | Vite |
| Routing | React Router |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |
| AI integration | Google Gemini via Google Gen AI SDK |
| Google sign-in | Google OAuth ID-token verification |
| API verification | Postman |
| Version control | Git and GitHub |

## Architecture and Project Structure

```text
AI-Ticket-Management-System/
├── README.md
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── config/
│   ├── accounts/
│   │   ├── models.py
│   │   ├── permissions.py
│   │   ├── serializers.py
│   │   ├── urls.py
│   │   └── views.py
│   └── ticket_Api/
│       ├── ai_services/
│       │   ├── complaint_classifier.py
│       │   └── reply_generator.py
│       ├── analytics.py
│       ├── management/
│       │   └── commands/
│       │       └── run_sla_monitor.py
│       ├── migrations/
│       ├── audit.py
│       ├── models.py
│       ├── serializers.py
│       ├── urls.py
│       └── views.py
└── frontend/
    ├── public/
    ├── src/
    │   ├── assets/
    │   ├── pages/
    │   │   ├── admin/
    │   │   ├── agent/
    │   │   └── customer/
    │   ├── utils/
    │   │   └── api.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── package.json
    └── vite.config.js
```

## Prerequisites

Install the following before starting the application:

- Python 3.12 or later.
- Node.js and npm (compatible with the Vite version in `frontend/package.json`).
- MySQL Server.
- Git.
- Google OAuth Web Client ID for Google sign-in/linking.
- Gemini API key for live AI classification and reply suggestions.

## Backend Setup

### 1. Clone the repository

```powershell
git clone https://github.com/anjalipatharla/AI-Ticket-Management-System.git
cd AI-Ticket-Management-System
```

### 2. Create and activate a virtual environment

Run from the repository root:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### 3. Install Python dependencies

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 4. Configure the backend environment

```powershell
Copy-Item .env.example .env
```

Create the MySQL database, then update the database credentials and other values in `backend/.env`. See [Environment Variables](#environment-variables).

### 5. Apply migrations and check the project

```powershell
python manage.py migrate
python manage.py check
```

### 6. Start the backend server

```powershell
python manage.py runserver
```

The backend API is available at:

```text
http://127.0.0.1:8000/api/
```

## Frontend Setup

Open a **second terminal** from the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Vite prints the local frontend URL in the terminal (normally `http://localhost:5173/`).

Other available frontend commands:

```powershell
npm run build
npm run lint
npm run preview
```

- `npm run build` creates a production build in `frontend/dist/`.
- `npm run lint` runs ESLint.
- `npm run preview` serves the production build locally for preview.

The frontend API utility currently targets `http://127.0.0.1:8000/api`. Start the Django backend before using frontend features that make API requests.

## Environment Variables

The backend uses `backend/.env.example` as the configuration template. Copy it to `backend/.env` and replace the placeholders.

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | Private Django secret key |
| `DEBUG` | Django debug setting; use `False` in production |
| `ALLOWED_HOSTS` | Comma-separated allowed host names |
| `DB_NAME` | MySQL database name |
| `DB_USER` | MySQL username |
| `DB_PASSWORD` | MySQL password |
| `DB_HOST` | MySQL host |
| `DB_PORT` | MySQL port |
| `GOOGLE_CLIENT_ID` | Google OAuth Web Client ID |
| `GEMINI_API_KEY` | Google Gemini API key |
| `EMAIL_BACKEND` | Django email backend |
| `DEFAULT_FROM_EMAIL` | Sender address for outgoing email |
| `EMAIL_HOST`, `EMAIL_PORT` | SMTP server configuration |
| `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` | SMTP credentials |
| `EMAIL_USE_TLS` | Whether SMTP uses TLS |

For local development, the example uses Django's console email backend. Password-reset email content is printed in the Django terminal. Configure a real SMTP provider before deploying email workflows.

**Never commit the real `.env` file, API keys, database passwords, or other credentials.** The frontend `.gitignore` excludes local environment files and `node_modules/`.

## Application Roles and Access Control

| Role | Main capabilities |
|---|---|
| CUSTOMER | Submit complaints, view own complaints and tickets, use published knowledge content, and communicate on own tickets |
| AGENT | Review pending complaints, convert complaints into tickets, manage assigned tickets, communicate with customers, and request AI reply suggestions |
| ADMIN | Manage agents and customers, access all tickets, view operational analytics, and retrieve audit records |

Public registration creates a CUSTOMER account. Users cannot promote themselves or change their own application role.

### Creating the first application administrator

A Django superuser and an application ADMIN role are separate concepts:

1. Run `python manage.py createsuperuser` from `backend/`.
2. Sign in to Django admin at `/admin/`.
3. Open Accounts → User profiles.
4. Set the intended user's application role to `ADMIN`.

## Implemented API Endpoints

All paths below are relative to `http://127.0.0.1:8000`.

### Authentication and Accounts

Base path: `/api/accounts/`

| Method | Endpoint | Access |
|---|---|---|
| POST | `register/` | Public |
| POST | `login/` | Public |
| POST | `token/refresh/` | Public |
| POST | `logout/` | Authenticated |
| GET, PATCH | `profile/` | Authenticated; own profile |
| POST | `forgot-password/` | Public |
| POST | `reset-password/` | Public; valid reset token required |
| POST | `google/` | Public; valid Google ID token required |
| POST | `google/link/` | Authenticated |
| PATCH | `users/<user_id>/role/` | Application ADMIN |

### Admin Agent Management

Base path: `/api/accounts/admin/agents/`

| Method | Endpoint | Access |
|---|---|---|
| GET, POST | `admin/agents/` | Application ADMIN |
| GET, PATCH | `admin/agents/<profile_id>/` | Application ADMIN |
| PATCH | `admin/agents/<user_id>/status/` | Application ADMIN |

### Admin Customer Management

Base path: `/api/accounts/admin/customers/`

| Method | Endpoint | Access |
|---|---|---|
| GET | `admin/customers/` | Application ADMIN |
| GET, PATCH | `admin/customers/<profile_id>/` | Application ADMIN |
| PATCH | `admin/customers/<user_id>/status/` | Application ADMIN |

**ID note:** Detail endpoints use the `UserProfile` ID. The status endpoints use the related Django `User` ID.

### Complaints and Tickets

Base path: `/api/`

| Method | Endpoint | Access |
|---|---|---|
| POST | `complaints/` | CUSTOMER |
| GET | `complaints/my/` | CUSTOMER; own complaints |
| GET | `complaints/pending/` | AGENT or ADMIN |
| GET | `complaints/<complaint_id>/` | Authorized complaint user |
| POST | `complaints/<complaint_id>/convert/` | AGENT |
| GET | `tickets/` | Authenticated; role-filtered |
| GET | `tickets/<ticket_id>/` | Ticket owner, assigned agent, or ADMIN |
| PATCH | `tickets/<ticket_id>/update/` | Assigned agent or ADMIN |
| POST | `tickets/<ticket_id>/assign/` | Authorized ticket-management role |
| GET | `tickets/<ticket_id>/history/` | Authorized ticket user |
| GET, POST | `tickets/<ticket_id>/messages/` | Ticket owner, assigned agent, or ADMIN |
| GET | `tickets/<ticket_id>/first-response/` | Authenticated; subject to permissions |
| POST | `tickets/<ticket_id>/ai-reply/` | Assigned agent or ADMIN |

### Knowledge Base and FAQs

| Method | Endpoint | Purpose |
|---|---|---|
| GET, POST | `knowledge/categories/` | List/create categories |
| GET, PUT, PATCH, DELETE | `knowledge/categories/<id>/` | Retrieve/manage a category |
| GET, POST | `knowledge/articles/` | List/create articles |
| GET, PUT, PATCH, DELETE | `knowledge/articles/<id>/` | Retrieve/manage an article |
| POST | `knowledge/articles/<id>/publish/` | Publish an article |
| GET, POST | `faqs/` | List/create FAQs |
| GET, PUT, PATCH, DELETE | `faqs/<id>/` | Retrieve/manage an FAQ |
| POST | `faqs/<id>/publish/` | Publish an FAQ |

### Audit Logs and Analytics

| Method | Endpoint | Access / purpose |
|---|---|---|
| GET | `admin/audit-logs/` | Application ADMIN; retrieve audit records |
| GET | `analytics/dashboard/` | Dashboard analytics |
| GET | `analytics/tickets/` | Ticket analytics |
| GET | `analytics/agents/` | Agent performance analytics |
| GET | `analytics/sla/` | SLA analytics |
| GET | `analytics/trends/` | Trend analytics |

Protected endpoints use a bearer access token:

```http
Authorization: Bearer <access_token>
```

Actual permissions depend on each endpoint's permission classes and object-level access checks.

## AI Integration and Reliability

The backend uses the Google Gen AI SDK with the configured Gemini model for two support workflows.

### Complaint Classification

When a customer submits a complaint, Gemini is asked to return structured values:

- Category: BILLING, TECHNICAL, ACCOUNT, or OTHER.
- Suggested priority: LOW, MEDIUM, HIGH, or CRITICAL.
- Sentiment: POSITIVE, NEUTRAL, or NEGATIVE.
- Short complaint summary.

The response is validated before it is used by the complaint workflow.

If classification fails (for example, because the API key is missing or the service returns an error), complaint creation continues with fallback values:

| Field | Fallback |
|---|---|
| Category | OTHER |
| Priority | MEDIUM |
| Sentiment | NEUTRAL |
| Summary | AI classification is currently unavailable. |

Fallback values are not an AI classification result.

### Agent Reply Suggestions

The reply generator uses ticket details and recent conversation history to create a draft. The endpoint returns the suggestion to an authorized agent; it does not create a ticket message or send an email.

AI output must be reviewed by a support agent before it is sent to a customer. Prompt instructions are risk-reduction measures, not a guarantee against prompt injection or inaccurate output.

## SLA Monitoring and Escalation

SLA policies define response and resolution targets for ticket priorities. Each ticket's SLA record tracks deadlines and response/resolution status. The monitoring process checks deadlines and creates escalation records for applicable breaches.

Run the monitoring command manually from `backend/`:

```powershell
python manage.py run_sla_monitor
```

For repeated monitoring, configure the command with Windows Task Scheduler or an appropriate production scheduler. The management command does not run continuously by itself.

## Testing

Run backend tests from `backend/` with the virtual environment activated and database prerequisites configured:

```powershell
python manage.py test accounts
python manage.py test ticket_Api.tests
python manage.py test
```

The ticket API tests cover workflows such as complaints, tickets, permissions, SLA/escalation, knowledge content, messaging, and AI reply generation. Relevant AI behavior is mocked in automated tests so those tests do not require a live Gemini API call.

The latest test count previously documented for the backend was **100 passing tests**. Rerun the commands above to verify the current checkout after further changes.

For frontend checks, run from `frontend/`:

```powershell
npm run lint
npm run build
```

## Security Notes and Limitations

- Keep real secrets in local environment files and never commit them.
- Use a strong private Django `SECRET_KEY`.
- Set `DEBUG=False` and configure production `ALLOWED_HOSTS` before deployment.
- Use HTTPS in production.
- Configure a production email provider before enabling real email delivery.
- Use database credentials with only the permissions the application requires.
- Review CORS/CSRF, rate limiting, logging, and deployment settings before production use.
- Keep AI-generated replies subject to human review.
- The frontend API utility currently uses a local development API URL; configure an appropriate deployment URL before production.
- Production deployment and operational monitoring are not documented as completed.

## Planned Work

- Complete and verify frontend navigation and end-to-end integration for all admin management screens.
- Broader end-to-end testing across the integrated application.
- Production deployment, hosting configuration, and operational monitoring.
- Further notification and reporting workflows as requirements evolve.

## Repository

[AI-Ticket-Management-System on GitHub](https://github.com/anjalipatharla/AI-Ticket-Management-System)


## Docker Development Setup

This Docker Compose configuration is for **local development**. It starts MySQL, the Django API, and the React/Vite development server.

### Prerequisites

- Docker Desktop with Docker Compose v2.

### 1. Create the root Docker environment file

Run from the repository root:

```powershell
Copy-Item .env.docker.example .env
```

Edit the root `.env` and replace the example `DB_PASSWORD` with a strong local password.

### 2. Create the backend environment file

```powershell
Copy-Item backend/.env.example backend/.env
```

Set a private Django `SECRET_KEY` in `backend/.env`. The Compose configuration supplies the database connection values to the backend container. Keep both environment files private and never commit real credentials.

### 3. Build and start the application

From the repository root:

```powershell
docker compose up --build
```

Open:

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000/api/

### 4. Apply migrations

Open another terminal in the repository root:

```powershell
docker compose exec backend python manage.py migrate
```

To create an administrator account:

```powershell
docker compose exec backend python manage.py createsuperuser
```

Stop the services with `Ctrl+C` or run:

```powershell
docker compose down
```

To also delete the local MySQL data volume, run `docker compose down -v`. This permanently removes the database data.

**Note:** The Compose setup uses the MySQL root account for local development simplicity. Do not use this database configuration as-is in production. Production deployment requires a least-privilege database user, hardened Django settings, HTTPS, and a production application server.

## Continuous Integration

The GitHub Actions workflow is located at `.github/workflows/backend-auth-tests.yml`. It is configured to run on pushes to the listed development branches and on pull requests targeting `main`.

The workflow contains two jobs:

- **Backend checks:** starts a MySQL 8 service, installs Python dependencies, runs `python manage.py check`, and executes `python manage.py test`.
- **Frontend checks:** installs dependencies using `npm ci`, runs `npm run lint`, and runs `npm run build`.

CI uses placeholder values for external credentials; it does not require personal Google OAuth or Gemini API keys. A committed workflow is not proof that the checks pass. Verify the latest run in the repository's **Actions** tab before describing the pipeline as passing or adding it as a verified resume achievement.
