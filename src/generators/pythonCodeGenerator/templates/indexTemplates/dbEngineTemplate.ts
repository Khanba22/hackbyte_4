export const DB_ENGINE_TEMPLATE = `
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

# Load environment variables from the .env file in the root directory
load_dotenv()

# Retrieve the database URL from environment variables
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("No DATABASE_URL found in environment variables. Please set it in your .env file.")

# Create the SQLAlchemy engine with connection pool configuration
# For SQLite, special arguments are needed to allow multithreading
engine_args = {}

if DATABASE_URL.startswith("sqlite"):
    engine_args["connect_args"] = {"check_same_thread": False}

# Connection pool configuration
# pool_size: number of connections to maintain persistently
# max_overflow: additional connections that can be created beyond pool_size
# pool_timeout: seconds to wait before giving up on getting a connection
# pool_recycle: seconds before recreating a connection (prevents stale connections)
# pool_pre_ping: test connections before using them (recommended for production)
engine_args.update({
    "pool_size": 20,           # Base pool size (increase from default 5)
    "max_overflow": 10,        # Additional connections (keep at 10 or increase)
    "pool_timeout": 30,        # Wait up to 30 seconds for a connection
    "pool_recycle": 3600,      # Recycle connections after 1 hour
    "pool_pre_ping": True,     # Verify connections before using
})

engine = create_engine(DATABASE_URL, **engine_args)

# Ensure models are imported and create any missing tables (dev convenience)
try:
    from src.models import Base  # type: ignore
    Base.metadata.create_all(bind=engine)
except Exception:
    # Avoid hard-failing app startup if migrations handle schema creation
    pass

# Create a SessionLocal class. This class will be a factory for new
# Session objects.
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    """
    FastAPI Dependency to get a database session.

    This function yields a new database session for each request and ensures
    it is closed properly after the request is finished, even if an
    error occurs.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
`