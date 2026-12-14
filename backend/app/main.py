import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import navigation, notifications, opportunities, participations
from app.tasks import send_deadline_reminders


@asynccontextmanager
async def lifespan(_: FastAPI):
    async def reminder_loop():
        while True:
            await asyncio.to_thread(send_deadline_reminders)
            await asyncio.sleep(3600)

    reminder_task = asyncio.create_task(reminder_loop())
    yield
    reminder_task.cancel()
    try:
        await reminder_task
    except asyncio.CancelledError:
        pass


app = FastAPI(
    title="TPP Opportunity Platform API",
    version="1.0.0",
    description="Backend for opportunity registration, notifications, discovery, and role-based navigation.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(opportunities.router)
app.include_router(participations.router)
app.include_router(notifications.router)
app.include_router(navigation.router)


@app.get("/health")
def health():
    return {"status": "ok"}
