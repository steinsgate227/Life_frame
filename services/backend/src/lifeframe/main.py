"""Life Frame API application entry point."""

from fastapi import FastAPI

from lifeframe.modules.assets.router import router as assets_router
from lifeframe.modules.projects.router import router as projects_router
from lifeframe.db.init_db import init_db

app = FastAPI(title="Life Frame API", version="0.1.0")
app.include_router(projects_router, prefix="/api/v1")
app.include_router(assets_router, prefix="/api/v1")


@app.on_event("startup")
def initialize_development_database() -> None:
    init_db()


@app.get("/health", tags=["system"])
def health() -> dict[str, str]:
    """Report whether the API process is responding."""
    return {"status": "ok"}
