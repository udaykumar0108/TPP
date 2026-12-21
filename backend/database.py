"""The original API and dashboard map different columns on overlapping table names."""
from sqlalchemy.orm import DeclarativeBase

from app.database import SessionLocal, engine, get_db


class Base(DeclarativeBase):
    """Registry for backend.models, independent of app.models."""
