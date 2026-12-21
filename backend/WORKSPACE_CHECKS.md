# Workspace integration checks

The browser run used the current Vite app on 127.0.0.1 port 5182, the FastAPI app on port 8012 and isolated PostgreSQL on port 5446. Accounts, documents and workflow records were synthetic. The existing service on port 8000 and the configured database were left untouched.

| Signed-in role | Dashboard and sidebar visits | Authenticated API reads | Examples of records checked |
| --- | ---: | ---: | --- |
| Provider | 5 | 8 | Profile, document, published listings, participant data, notifications |
| Student | 10 | 21 | Applications, interviews, internship, project, workshops, learning |
| TPO | 13 | 21 | College connections, student roster, applications, placements, team, learning |
| HR | 10 | 14 | Recruiters, jobs, internship, applicant filters, scheduled interview |
| Platform admin | 7 | 12 | Users, organizations, provider reviews, settings, projects |

The 45 visits count shared destinations separately for each role. Page checks covered sign-in, navigation and rendering. Selected write flows used the browser and direct authenticated HTTP requests. The checks do not cover every possible field combination, animation, external email or production data migration.

## Repeat the integration test

Use the backend directory with the project dependencies and required app configuration installed. Run `python -m pytest -q tests/test_workspace_integration.py`. The test overrides both database dependencies with isolated SQLite sessions and stores files in a temporary directory. It signs in through the login endpoint, checks all five roles, verifies provider review, private files, publication, enrollment, completion, suspension and project permissions, and checks the read endpoints above.

## Run locally

For a fresh development PostgreSQL database, configure the backend's DATABASE_URL and SECRET_KEY, then run `python -m app.init_db` from the backend directory. Start the app with `python -m uvicorn app.main:app --host 127.0.0.1 --port 8012`. Set VITE_API_BASE_URL to `http://127.0.0.1:8012` in the frontend process and run `npm run dev -- --host 127.0.0.1 --port 5182`.

The initializer creates missing tables. It does not rewrite existing legacy provider or learning tables. An existing deployment using another schema needs a reviewed migration for provider ownership, shared opportunity IDs and learning record ownership before switching over.

The provider dashboard uses `/api/providers/me/participants` for its list. The separate paged participation client uses `/api/participations/managed`.
