from pathlib import Path
from uuid import UUID

from sqlalchemy import URL, create_engine, text
from sqlalchemy.engine import Connection


def database(owner=False):
    key, user = ("db_password", "postgres") if owner else ("app_password", "knowledge_app")
    password = Path("/run/secrets", key).read_text().strip()
    url = URL.create("postgresql+psycopg", username=user, password=password,
                     host="db", database="knowledge")
    return create_engine(url, pool_pre_ping=True, connect_args={"connect_timeout": 3})


def set_tenant(conn: Connection, tenant: UUID):
    # Transaction-local setting prevents leakage through pooled connections.
    conn.execute(text("SELECT set_config('app.tenant', :id, true)"), {"id": str(tenant)})
