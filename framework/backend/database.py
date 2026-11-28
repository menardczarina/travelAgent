import os
import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# SQLite is the default database
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
DATAS_DIR = os.path.abspath(os.path.join(BACKEND_DIR, "../../datas"))
os.makedirs(DATAS_DIR, exist_ok=True)
SQLITE_URL = f"sqlite:///{os.path.join(DATAS_DIR, 'travel_agent.db')}"

# PostgreSQL is optional. Check if a PostgreSQL DATABASE_URL is configured.
POSTGRES_URL = os.getenv("DATABASE_URL")

IS_POSTGRES = False
engine = None

if POSTGRES_URL and POSTGRES_URL.startswith("postgresql"):
    try:
        # Try initializing PostgreSQL connection
        engine = create_engine(POSTGRES_URL, pool_pre_ping=True)
        # Validate connection
        with engine.connect() as conn:
            logger.info("Successfully connected to PostgreSQL (PostGIS enabled).")
            IS_POSTGRES = True
    except Exception as e:
        logger.warning(f"Failed to connect to PostgreSQL ({e}). Falling back to SQLite database.")

if not IS_POSTGRES:
    logger.info(f"Using SQLite database at: {SQLITE_URL}")
    # Fallback/Default to SQLite
    engine = create_engine(
        SQLITE_URL, 
        connect_args={"check_same_thread": False}  # Allow FastAPI to use the same connection in multiple threads
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
