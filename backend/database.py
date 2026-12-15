 feature/new-modules-16,18,19,21


import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL is missing from the .env file")

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()

import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from sqlalchemy.engine import URL

# Keep secrets/settings in backend/.env or the process environment.
load_dotenv(Path(__file__).with_name(".env"))

database_url = os.getenv("DATABASE_URL")
postgres_settings = {
    "username": os.getenv("DB_USER"),
    "password": os.getenv("DB_PASSWORD"),
    "host": os.getenv("DB_HOST"),
    "port": os.getenv("DB_PORT"),
    "database": os.getenv("DB_NAME"),
}

# An explicit PostgreSQL URL takes precedence over the existing DB_* settings.
if database_url:
    if not database_url.startswith("postgresql"):
        raise ValueError("DATABASE_URL must use PostgreSQL.")
    engine = create_engine(database_url, pool_pre_ping=True)
elif all(postgres_settings.values()):
    engine = create_engine(
        URL.create(
            drivername="postgresql+psycopg",
            username=postgres_settings["username"],
            password=postgres_settings["password"],
            host=postgres_settings["host"],
            port=int(postgres_settings["port"]),
            database=postgres_settings["database"],
        ),
        pool_pre_ping=True,
    )
elif any(postgres_settings.values()):
    missing_settings = [
        key for key, value in postgres_settings.items() if not value
    ]
    raise ValueError(
        "Incomplete PostgreSQL configuration. Missing: "
        + ", ".join(missing_settings)
    )
else:
    raise ValueError(
        "PostgreSQL is required. Set DATABASE_URL or all DB_USER, DB_PASSWORD, "
        "DB_HOST, DB_PORT, and DB_NAME values in backend/.env."
    )

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    """Declarative base whose metadata is used by Alembic migrations."""

    pass
 main
