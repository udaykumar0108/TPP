# TPP Project Work Summary

This document summarizes the recent TPP work completed across the project and
the associated testing. It was prepared on December 11, 2026.

## Registration and authentication

- Added a public registration chooser at `/register` with Student, TPO / College,
  and HR / Company options.
- Connected the TPO option to the existing `TPORegistration` page at
  `/tpo/register`; no duplicate registration forms were added.
- Consolidated the login page to one registration entry point while preserving
  email verification and resend-verification as separate account functions.
- Kept registration routes public and preserved protected routes and role-based
  access.
- Made the student active-roster check consistent between login and refresh.

## Frontend improvements and integration

- Added a student events view backed by the existing events API.
- Added branch and graduation-year filters to student job discovery.
- Made roster-controlled student email read-only in the profile.
- Refreshed the signed-in navigation, dashboard, quick-action links, statistic
  cards, loading and empty states, and admin dashboard styling.
- Checked the signed-in UI at mobile and desktop widths.

## Database and backend

- Investigated the login `users.designation` error. The model was correct; the
  local database was behind the existing migration that adds the column.
- Backed up the local database before upgrading. The custom-format archive was
  verified with `pg_restore --list`:
  `C:\Users\HP\AppData\Local\TPP\database-backups\TPP_tpp_db_before_upgrade_20261211_111659.dump`
- Applied the existing migration chain from `e97bc35612ac` to
  `b6c4e82a1d70`. No new migration was needed. Verified that
  `users.designation` exists, job status is non-null, and Alembic reports no
  model drift.
- Created a separate `tpp_integration_test` PostgreSQL database for automated
  integration testing.
- Updated backend setup documentation and `.env.example` with PostgreSQL,
  SMTP, token-expiry, and optional initial-admin configuration guidance.

## Demo test accounts

The following local `tpp_db` demo accounts were created and verified. Each
account has an active status; the TPO and student are associated with a demo
college and roster, and the HR account is associated with a verified demo
company.

| Role | Username / email | Password |
|---|---|---|
| Platform Admin | `admin.demo@example.com` | `Test@123` |
| TPO | `tpo.demo@example.com` | `Test@123` |
| HR / Company | `hr.demo@example.com` | `Test@123` |
| Student | `student.demo@example.com` | `Test@123` |

**These are local testing credentials only.** `Test@123` is intentionally
simple and must not be used in production or on a publicly accessible
deployment. The Platform Admin account has elevated privileges.

## Validation performed

- Frontend production build: passed (`npm run build`).
- Frontend lint: passed (`npm run lint`).
- Backend Python compilation: passed.
- Backend PostgreSQL integration suite: 19 tests passed on the dedicated test
  database.
- Live login checks: all four demo accounts returned HTTP 200, and
  `/api/auth/me` returned HTTP 200 with the expected role.
- Browser checks: Student and Platform Admin could sign in and load their
  dashboards. The frontend and backend health endpoint responded successfully.

The demo Student dashboard currently has no published opportunities or
applications. A TPO or HR tester can publish a job before testing the student
application flow.

## Deferred items and project state

- Per the project discussion, HR / Company module work is being handled
  separately and deferred.
- The audit also noted that platform maintenance mode is stored but not enforced
  across API requests, and CSV import is not implemented.
- No commits or pushes were made.

## Files changed

- `README.md`
- `backend/.env.example`
- `backend/README.md`
- `backend/api/routes/auth.py`
- `backend/tests/test_api.py`
- `frontend/src/App.tsx`
- `frontend/src/components/layouts/DashboardLayout.tsx`
- `frontend/src/components/layouts/Sidebar.tsx`
- `frontend/src/pages/Dashboard.tsx`
- `frontend/src/pages/Login.tsx`
- `frontend/src/pages/Register.tsx`
- `frontend/src/pages/admin/AdminDashboard.tsx`
- `frontend/src/pages/student/JobOpportunities.tsx`
- `frontend/src/pages/student/StudentEvents.tsx`
- `frontend/src/pages/student/StudentProfile.tsx`
