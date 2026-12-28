from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app import agent, search
from app.access import engine, router
from app.events import lifespan
from app.content import router as content_router

app = FastAPI(
    lifespan=lifespan,
    title="河南行销智库",
    version="0.6.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)
app.include_router(router)
app.include_router(content_router)
app.include_router(search.router)
app.include_router(agent.router)


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/ready")
def ready():
    """API readiness does not depend on the asynchronous worker."""
    try:
        with engine.connect() as conn:
            row = (
                conn.execute(
                    text("""
                SELECT version_num AS schema, extversion AS vector,
                    EXISTS (SELECT FROM heartbeat WHERE service='worker'
                            AND seen_at > now() - interval '30 seconds') AS worker
                FROM alembic_version CROSS JOIN pg_extension
                WHERE extname='vector' AND version_num='0003'
            """)
                )
                .mappings()
                .one()
            )
            return dict(row)
    except SQLAlchemyError as exc:
        raise HTTPException(503, "数据库或迁移尚未就绪") from exc
