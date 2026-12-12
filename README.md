# TPP
# Training & Placement Portal (TPP)

## Project Overview

The Training & Placement Portal (TPP) is a web application designed to help colleges manage placement activities, student profiles, job opportunities, events, workshops, and notifications.

**Current development stage:** Role-scoped Module 2 and Module 20 frontend integration
**Frontend technologies:** React, TypeScript, Vite, Tailwind CSS, React Router DOM  
**Backend technologies:** FastAPI, SQLAlchemy, PostgreSQL

---

## 1. Project Structure

The frontend is organized into the following folders:

```text
backend/
├── api/
│   └── routes/
├── migrations/
├── models/
├── tests/
├── database.py
├── main.py
└── schemas.py

frontend/
└── src/
    ├── assets/
    ├── components/
    │   ├── common/
    │   └── layouts/
    │       ├── Sidebar.tsx
    │       └── DashboardLayout.tsx
    ├── pages/
    │   ├── auth/
    │   ├── tpo/
    │   │   ├── CollegeProfile.tsx
    │   │   ├── PlacementTeam.tsx
    │   │   └── StudentManagement.tsx
    │   ├── student/
    │   │   ├── StudentProfile.tsx
    │   │   ├── JobOpportunities.tsx
    │   │   └── StudentEvents.tsx
    │   ├── events/
    │   │   └── EventsManagement.tsx
    │   ├── careers/
    │   │   └── CareersManagement.tsx
    │   ├── notifications/
    │   └── Dashboard.tsx
    ├── services/
    ├── hooks/
    ├── types/
    ├── utils/
    ├── App.tsx
    ├── App.css
    ├── index.css
    └── main.tsx
```

---

## 2. Module 2 – TPO Registration & College Management

### Completed frontend features

- Authenticated college profile view and edit using the college API, including identity, address, university, departments, graduation years, and placement-office details.
- Private college logo and verification-document upload and retrieval, with file type/size checks and college ownership enforcement.
- Placement team list, add, edit, search, and remove using the college-scoped API.
- Student roster create, edit, view, activate/deactivate, and confirmed removal, with server-side search, filters, and pagination.
- Student Details view includes profile information and application/placement progress from the backend.
- TPO dashboard displays database-backed student, event, active-job, application, shortlist/interview, and accepted-placement counts.
- College Jobs & Placements view shows authorized active jobs and accepted offers.
- Responsive shared navigation for mobile and desktop.

### Pending frontend features

- HR Connections remain unavailable: HR/company registration, verified company profiles, and a connection-request workflow are not implemented. The page explains this dependency instead of offering fake actions.
- Recent-activity feed is not available; the dashboard uses application and accepted-placement aggregate data instead.
- Administrator-driven email/organization verification is not implemented, so new registrations remain Pending until that workflow exists.

### Backend API completed

- Register, list, search, retrieve, update, and delete college profiles, scoped to the authenticated TPO's college.
- Filter colleges by city, state, and college type.
- Retrieve and partially update placement contact details for a college.
- Validate required college fields, placement email addresses, and phone numbers.
- Reject duplicate normalized organization identity matches and return identity-review status when sensitive identity fields change.
- Store college logo and verification documents outside public static assets; authenticated TPOs can access only their own college's files.
- Return appropriate validation, not-found, and conflict errors.

College endpoints are documented in [backend setup and routes](./backend/README.md).

---

## 3. Module 6 – Student Registration & Profile Management

### Completed frontend features

- Student profile page.
- Personal information form.
- Educational details.
- Skills information.
- Projects information.
- Certifications information.
- Internship information.
- Resume upload interface.
- Profile completion percentage.
- Save profile through the backend API.

**Note:** Student profile data is saved through the backend API. Resume selection remains local and is not uploaded or persisted.
The profile email is read-only because the college roster controls the account identity.

---

## 4. Module 14 – Events & Workshops Management

### Completed frontend features

- Events management page.
- Display college-scoped events from the backend API.
- Display total event count.
- Display published event count.
- Display draft event count.
- Student event browser for published upcoming events at the student's college and shared events.
- Create new events.
- Edit existing events.
- Delete events.
- Event form with title, description, date, time, venue, type, and status.

### Pending frontend features

- Student event registration.
- Participant management.
- Attendance tracking.

---

## 5. Module 20 – Job Openings & Career Opportunities

### TPO Careers Management

**Completed frontend features:**

- Role-scoped careers management for TPO and HR users.
- TPO job ownership filter and clear global-versus-college labels; global jobs are view-only to TPO users.
- Draft-first job creation and editing with publish, close, and reopen status transitions.
- Manage supported job attributes including category, employment type, work mode, salary/currency, skills, branch/year eligibility, CGPA, backlog and experience rules, recruitment type, walk-in flag, and application URL.
- View applicants and update their application status when authorized for the job.
- Display authorized job openings.
- Search jobs by title, company, and location.
- Display total job count.
- Display active and closed job counts.
- Add new job openings.
- Edit existing job openings.
- Delete job openings.
- Delete jobs only when no applications reference them.

Job details include:

- Job title.
- Company name.
- Location.
- Job type.
- Salary.
- Eligibility.
- Job description.
- Application deadline.
- Job status.

### Student Job Opportunities

**Completed frontend features:**

- Separate student opportunities page backed by the eligibility-filtered active-job API.
- Search and filter by location, job type, category, work mode, experience, recruitment type, walk-in status, skill, eligibility, branch, and graduation year.
- Save/unsave opportunities and submit internal applications; view saved jobs and application status.
- Open external application links when provided. External submissions are not tracked as internal applications.
- Display salary details.
- Display eligibility requirements.
- Display application deadlines.
- Display job descriptions.
- Responsive opportunity detail view with qualifications, skills, location, work mode, experience, recruitment, salary, and deadline where provided.

**Current route:**

`/student/jobs`

### Backend API completed

- Create, list, retrieve, update, and delete role-scoped job openings, including draft and publication transitions.
- Enforce TPO college-job ownership and HR global-job-only access.
- Filter student opportunities by visibility, target college, and recorded eligibility.
- Persist saved opportunities, internal applications, and application status history.
- Validate job details, status transitions, deadlines, eligibility data, and application ownership.

Job endpoints and query parameters are documented in [backend setup and routes](./backend/README.md).

### Remaining limitations

- Numeric salary range filters are unavailable because salary is stored as display text rather than normalized bounds.
- Internal application tracking does not record whether a student completed an external application-link workflow.
- Student resume selection remains local and is not securely uploaded or persisted.

---

## 6. Dashboard and Navigation

### Completed frontend features

- Dashboard page.
- Sidebar navigation.
- Dashboard layout.
- React Router configuration.
- Navigation between implemented pages.

### Navigation links

- Dashboard.
- College Management.
- Placement Team.
- Student Management.
- College Jobs & Placements.
- HR Connections (dependency notice; no fake connection workflow).
- Student Profile.
- Events & Workshops.
- College Events.
- Career Opportunities.
- Notifications.

---

## 7. Frontend Development Notes

The Module 2 and Module 20 screens described above use the authenticated backend
APIs for supported data. Authentication tokens are kept in `sessionStorage` for
the current browser tab. Resume selection remains local to the student profile
form and is not uploaded or persisted.

The FastAPI backend uses SQLAlchemy with the configured PostgreSQL database.
The Module 2 and Module 20 endpoints reuse the existing `colleges` and `jobs`
tables where possible and add tables/columns for saved opportunities, internal
applications, verification metadata, private uploads, and application history.
Apply the additive Alembic revisions to a configured local database before
running the application. See
[backend setup and routes](./backend/README.md) for setup, API details, and tests.

---

## 8. Git Development

**Repository:** https://github.com/udaykumar0108/TPP.git

**Working branch:** `feature/assigned-modules-rebuild`

Development changes have been committed and pushed to this feature branch previously.

Do not commit or push changes without developer approval.

---

## 9. Next Frontend Development Tasks

### Module 2 and Module 20 backend-dependent work

- HR Connections require HR/company registration, company verification, and connection-management APIs.
- Email and organization verification require email delivery and an administrator review workflow.
- Recent activity feed, student resume storage, and external-application completion tracking are not implemented.

### Module 14

- [ ] Implement student event browsing.
- [ ] Implement event registration.
- [ ] Implement participant management.
- [ ] Implement attendance tracking.

### Module 9 – Notifications

- [ ] Implement notifications page.
- [ ] Display notifications.
- [ ] Add notification read/unread functionality.
- [ ] Add notification management features.

### General frontend improvements

- [ ] Improve responsive design.
- [ ] Add form validation.
- [ ] Add loading and error states where needed.
- [ ] Improve UI consistency across modules.
- [ ] Test all implemented pages and buttons.

---

## 10. Current Project Status

The Module 2 and Module 20 frontend pages use role-scoped backend APIs for the
implemented workflows. HR Connections, verification review, recent activity,
student resume storage, and numeric salary filtering remain incomplete.

**Current focus:** Implementing backend support for the documented Module 2 and Module 20 gaps without presenting mock persistence.

**Last updated:** 9 December 2026
﻿# TPP - Training and Placement Portal

## Frontend setup
Install Node.js, then run from the project root:

```powershell
npm.cmd ci --prefix .\frontend
npm.cmd run build --prefix .\frontend
npm.cmd run dev --prefix .\frontend
```

Frontend API default: http://localhost:8000

## Backend setup
Install Python 3.12 and PostgreSQL. Open PowerShell in the backend folder:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Copy .env.example to .env and configure local database credentials and a new JWT secret.
Create the PostgreSQL database, then run:

```powershell
python -m app.init_db
python -m uvicorn app.main:app --reload
```

API documentation: http://127.0.0.1:8000/docs

Important: init_db uses SQLAlchemy create_all. It does not automatically execute SQL migration files.
Coordinate shared database changes with the integration owner.
Never share real .env files, credentials or tokens.

---

## 11. Member 4 HR and TPO Module Setup

### Frontend
From the project root, run:

    npm.cmd ci --prefix .\frontend
    npm.cmd run build --prefix .\frontend
    npm.cmd run dev --prefix .\frontend

### Backend
Install Python 3.12 and PostgreSQL. From the backend folder, create a virtual environment and install requirements:

    python -m venv venv
    .\venv\Scripts\Activate.ps1
    pip install -r requirements.txt

Copy .env.example to .env and configure local credentials.

IMPORTANT: Do not run database initialization or SQL migrations until Main and Member 4 database models and migrations have been reconciled.

Start the API only after database integration is verified:

    python -m uvicorn app.main:app --reload

API documentation: http://127.0.0.1:8000/docs

Never share real .env files, credentials, or tokens.
