from pathlib import Path

from alembic import context
from psycopg import sql

from app.db import database

with database(owner=True).begin() as connection:
    connection.exec_driver_sql("SELECT pg_advisory_xact_lock(761245)")
    # Bootstrap the dedicated database before granting rights in the first migration.
    # Only the one-shot migration container needs both secret files.
    with connection.connection.driver_connection.cursor() as cursor:
        cursor.execute("SELECT 1 FROM pg_roles WHERE rolname='knowledge_app'")
        if cursor.fetchone() is None:
            password = Path("/run/secrets/app_password").read_text().strip()
            cursor.execute(sql.SQL("CREATE ROLE knowledge_app LOGIN PASSWORD {}").format(
                sql.Literal(password)
            ))
        cursor.execute("CREATE EXTENSION IF NOT EXISTS vector")
        cursor.execute("REVOKE CREATE ON SCHEMA public FROM PUBLIC")
    context.configure(connection=connection)
    with context.begin_transaction():
        context.run_migrations()
