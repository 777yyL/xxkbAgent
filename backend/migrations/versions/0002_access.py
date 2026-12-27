"""Access sessions and optimistic editing inside a tenant."""

from alembic import op

revision = "0002"
down_revision = "0001"


def upgrade():
    op.execute("""CREATE TABLE access_revision (
        tenant_id uuid PRIMARY KEY REFERENCES tenant,
        version bigint NOT NULL DEFAULT 1
    )""")
    op.execute("INSERT INTO access_revision(tenant_id) SELECT id FROM tenant")
    op.execute("""CREATE TABLE access_session (
        tenant_id uuid NOT NULL REFERENCES tenant,
        digest text NOT NULL,
        account_id uuid NOT NULL,
        expires_at timestamptz NOT NULL,
        PRIMARY KEY (tenant_id,digest),
        FOREIGN KEY (tenant_id,account_id) REFERENCES account
    )""")
    for table in ("access_revision", "access_session"):
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")
        op.execute(f"""CREATE POLICY tenant_scope ON {table} TO knowledge_app
            USING (tenant_id = NULLIF(current_setting('app.tenant', true),'')::uuid)""")
    op.execute("GRANT SELECT, UPDATE ON access_revision TO knowledge_app")
    op.execute("GRANT SELECT, INSERT, DELETE ON access_session TO knowledge_app")
    op.execute(
        "CREATE INDEX directory_parent ON directory(tenant_id,parent_id,position)"
    )
    op.execute("CREATE INDEX grant_scope ON role_grant(tenant_id,directory_id)")
    op.execute("CREATE INDEX session_account ON access_session(tenant_id,account_id)")


def downgrade():
    op.execute("DROP INDEX directory_parent, grant_scope")
    op.execute("DROP TABLE access_session, access_revision")
