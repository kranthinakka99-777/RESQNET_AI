from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import SessionLocal, create_database_engine, engine
from app.models import Base
from app.routers import auth, health, incidents, operations


def create_app(database_url: str | None = None) -> FastAPI:
    database_engine = engine if database_url is None else create_database_engine(database_url)
    session_factory = SessionLocal if database_url is None else sessionmaker(
        bind=database_engine,
        autoflush=False,
        expire_on_commit=False,
    )

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        with database_engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        Base.metadata.create_all(bind=database_engine)
        yield
        if database_url is not None:
            database_engine.dispose()

    application = FastAPI(
        title="RESQNET AI API",
        version="1.0.0",
        description="Emergency incident coordination API. AI assessments are advisory and require human review.",
        lifespan=lifespan,
    )
    application.state.engine = database_engine
    application.state.session_factory = session_factory
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )
    application.include_router(health.router)
    application.include_router(auth.router, prefix="/api/v1")
    application.include_router(incidents.router, prefix="/api/v1")
    application.include_router(operations.router, prefix="/api/v1")
    return application


app = create_app()