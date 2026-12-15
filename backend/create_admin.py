from app.db.session import SessionLocal
from app.core.initial_admin import create_initial_admin

db = SessionLocal()

try:
    create_initial_admin(db)
finally:
    db.close()