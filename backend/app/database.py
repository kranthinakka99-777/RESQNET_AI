from fastapi import Request
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


class Base(DeclarativeBase):
    pass


def create_database_engine(database_url: str):
    engine_options = {"pool_pre_ping": True}
    is_sqlite = database_url.startswith("sqlite")
    if is_sqlite:
        engine_options["connect_args"] = {"check_same_thread": False}

    database_engine = create_engine(database_url, **engine_options)
    if is_sqlite:
        @event.listens_for(database_engine, "connect")
        def enable_foreign_keys(connection, _record):
            cursor = connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return database_engine


engine = create_database_engine(settings.database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False, class_=Session)


def get_db(request: Request):
    session_factory = getattr(request.app.state, "session_factory", SessionLocal)
    session = session_factory()
    try:
        yield session
    finally:
        session.close()