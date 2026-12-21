"""Local database overrides are opt-in. Environment variables take priority."""
import os
from pathlib import Path

from dotenv import load_dotenv

if not os.environ.get("DATABASE_URL"):
    load_dotenv(Path(__file__).resolve().parents[1] / ".env.dashboard.local", interpolate=False)
