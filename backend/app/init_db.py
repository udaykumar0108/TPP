"""Create missing tables for the active app without replacing existing data."""
from app.database import Base, engine
from app import models  # Register mapped tables.


if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    print("TPP database tables ready.")
