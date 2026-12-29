from sqlalchemy import MetaData, create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from app.config import get_settings

settings = get_settings()
database_url = settings.effective_database_url
DB_SCHEMA = settings.safe_db_schema

connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}

engine = create_engine(
    database_url,
    connect_args=connect_args,
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    metadata = MetaData(schema=DB_SCHEMA)


def init_db() -> None:
    if DB_SCHEMA:
        with engine.begin() as conn:
            conn.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{DB_SCHEMA}"'))
    Base.metadata.create_all(bind=engine)
    _ensure_tract_writing_type_column()


def _ensure_tract_writing_type_column() -> None:
    inspector = inspect(engine)
    if not inspector.has_table("tracts", schema=DB_SCHEMA):
        return
    columns = {col["name"] for col in inspector.get_columns("tracts", schema=DB_SCHEMA)}
    if "writing_type" in columns:
        return
    table_ref = f'"{DB_SCHEMA}".tracts' if DB_SCHEMA else "tracts"
    with engine.begin() as conn:
        conn.execute(
            text(
                f"ALTER TABLE {table_ref} ADD COLUMN writing_type VARCHAR(30) NOT NULL DEFAULT 'reflection'"
            )
        )


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
