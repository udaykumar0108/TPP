# TPP
# Training & Placement Portal (TPP)

## Project Overview

The Training & Placement Portal (TPP) is a web application designed to help colleges manage placement activities, student profiles, job opportunities, events, workshops, and notifications.

**Current development stage:** Frontend foundation and backend API development  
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
    │   │   └── JobOpportunities.tsx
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

- College profile page.
- College information form.
- Placement team management.
- Add placement team members.
- Search placement team members.
- Remove placement team members.
- Student management page.
- Add student records.
- Search students by name, email, and department.
- View student details.
- Remove student records.

### Pending frontend features

- Student application management.
- College job management.
- HR connections management.
- Placement records management.

### Backend API completed

- Register, list, search, retrieve, update, and delete college profiles.
- Filter colleges by city, state, and college type.
- Retrieve and partially update placement contact details for a college.
- Validate required college fields, placement email addresses, and phone numbers.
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
- Save profile demonstration.

**Note:** Profile data and resume files are currently handled in frontend state and are not permanently stored.

---

## 4. Module 14 – Events & Workshops Management

### Completed frontend features

- Events management page.
- Display sample events.
- Display total event count.
- Display published event count.
- Display draft event count.
- Create new events.
- Edit existing events.
- Delete events.
- Event form with title, description, date, time, venue, type, and status.

### Pending frontend features

- Student event browsing.
- Student event registration.
- Participant management.
- Attendance tracking.

---

## 5. Module 20 – Job Openings & Career Opportunities

### TPO Careers Management

**Completed frontend features:**

- Careers management page.
- Display job openings.
- Search jobs by title, company, and location.
- Display total job count.
- Display active and closed job counts.
- Add new job openings.
- Edit existing job openings.
- Delete job openings.
- Close active job openings.
- Publish closed job openings again.
- Update job status.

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

- Separate student job opportunities page.
- Display active job openings.
- Search jobs by title, company, and location.
- Display salary details.
- Display eligibility requirements.
- Display application deadlines.
- Display job descriptions.
- View Details button added.
- Selected job state added for the upcoming job details popup.

**Current route:**

`/student/jobs`

### Backend API completed

- Create, list, retrieve, update, and delete job openings.
- Search by title, company, or location; filter by job type, eligibility, and status.
- Expose a student opportunities endpoint that excludes closed, expired, and undated jobs.
- Derive the `Expired` status from a past deadline when returning job data.
- Validate required job details, job type, status, and application deadline.

Job endpoints and query parameters are documented in [backend setup and routes](./backend/README.md).

### Pending frontend features

- Complete View Details popup.
- Student job application interface.
- Apply for jobs functionality.
- Application history for students.
- TPO applicant management.
- View applicant details.
- Update application statuses (Pending, Shortlisted, Rejected).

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
- Student Profile.
- Events & Workshops.
- Career Opportunities.
- Notifications.

---

## 7. Frontend Development Notes

The current frontend uses sample data and React state for demonstrations.

Important limitations:

- Data is not permanently stored.
- Refreshing the browser resets changes made to sample records.
- Resume files are not uploaded to a server.
- The frontend has not yet been connected to the backend API.
- Authentication and authorization still need to be integrated.

The FastAPI backend uses SQLAlchemy with the configured PostgreSQL database.
The Module 2 and Module 20 endpoints reuse the existing `colleges` and `jobs`
tables and did not require a schema migration. See
[backend setup and routes](./backend/README.md) for setup, API details, and tests.

---

## 8. Git Development

**Repository:** https://github.com/udaykumar0108/TPP.git

**Working branch:** `feature/assigned-modules-rebuild`

Development changes have been committed and pushed to this feature branch previously.

The latest Careers Management changes and Student Job Opportunities work still need to be pushed.

Do not merge into the main or develop branch without team approval.

---

## 9. Next Frontend Development Tasks

### Module 20

- [ ] Complete job details popup.
- [ ] Implement student job application interface.
- [ ] Implement student job application history.
- [ ] Implement TPO applicant management.
- [ ] Implement application status updates.

### Module 2

- [ ] Implement student application management.
- [ ] Implement college job management.
- [ ] Implement HR connections management.
- [ ] Implement placement records management.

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

The project has a working frontend foundation and implemented backend APIs for
college/TPO management and job opportunities. The frontend still uses demo state
and needs API integration, so it is not yet connected to those endpoints.

**Current focus:** Connecting the implemented frontend pages to the backend APIs and continuing the remaining module work.

**Last updated:** 9 December 2026
