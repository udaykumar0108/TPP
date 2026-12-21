"""Original API routers for the PostgreSQL contract suite."""
from fastapi import FastAPI

from backend.api.routes import (
    admin,
    auth,
    colleges,
    companies,
    connections,
    dashboard,
    events,
    jobs,
    live_projects,
    notifications,
    opportunities,
    participations,
    placement_team,
    providers,
    students,
    navigation,
    interviews,
)

app = FastAPI()
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(colleges.router)
app.include_router(companies.router)
app.include_router(companies.hr_company_router)
app.include_router(connections.router)
app.include_router(dashboard.router)
app.include_router(dashboard.hr_dashboard_router)
app.include_router(events.router)
app.include_router(jobs.router)
app.include_router(opportunities.router)
app.include_router(placement_team.router)
app.include_router(students.router)
app.include_router(notifications.router)
app.include_router(participations.router)
app.include_router(navigation.router)
app.include_router(interviews.router)
app.include_router(live_projects.router)
app.include_router(providers.router)
app.include_router(providers.admin_router)
