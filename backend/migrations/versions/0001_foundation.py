"""Tenant-scoped knowledge, access, ingestion, retrieval and operations."""
from alembic import op

revision = "0001"
down_revision = None

# Ordered by dependency. Each row has an immutable local identity within a tenant.
TABLES = {
    "account": """
        oa_id text NOT NULL, display_name text NOT NULL,
        enabled boolean NOT NULL DEFAULT true, UNIQUE (tenant_id, oa_id)
    """,
    "directory": """
        parent_id uuid, name text NOT NULL CHECK (btrim(name) <> ''),
        kind text NOT NULL CHECK (kind IN ('industry','business','common','folder')),
        position integer NOT NULL DEFAULT 0, enabled boolean NOT NULL DEFAULT true,
        CHECK (parent_id IS DISTINCT FROM id),
        FOREIGN KEY (tenant_id,parent_id) REFERENCES directory,
        UNIQUE NULLS NOT DISTINCT (tenant_id,parent_id,name)
    """,
    "membership": """
        account_id uuid NOT NULL, industry_id uuid NOT NULL,
        FOREIGN KEY (tenant_id,account_id) REFERENCES account,
        FOREIGN KEY (tenant_id,industry_id) REFERENCES directory,
        UNIQUE (tenant_id,account_id,industry_id)
    """,
    "role_grant": """
        account_id uuid NOT NULL, directory_id uuid,
        role text NOT NULL CHECK (role IN ('admin','directory','file')),
        CHECK ((role='admin') = (directory_id IS NULL)),
        FOREIGN KEY (tenant_id,account_id) REFERENCES account,
        FOREIGN KEY (tenant_id,directory_id) REFERENCES directory,
        UNIQUE NULLS NOT DISTINCT (tenant_id,account_id,role,directory_id)
    """,
    "material_type": """
        name text NOT NULL, enabled boolean NOT NULL DEFAULT true,
        position integer NOT NULL DEFAULT 0, UNIQUE (tenant_id,name)
    """,
    "tag": """
        name text NOT NULL, dimension text, enabled boolean NOT NULL DEFAULT true,
        UNIQUE (tenant_id,name)
    """,
    "asset": """
        storage_key uuid NOT NULL DEFAULT gen_random_uuid(), filename text NOT NULL,
        size_bytes bigint NOT NULL CHECK (size_bytes >= 0), mime text NOT NULL,
        checksum text NOT NULL, UNIQUE (tenant_id,storage_key)
    """,
    "knowledge": """
        title text NOT NULL CHECK (btrim(title) <> ''), summary text,
        directory_id uuid NOT NULL, type_id uuid, owner_id uuid NOT NULL,
        kind text NOT NULL CHECK (kind IN ('file','article','link')),
        original_id uuid, body text, url text,
        revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
        state text NOT NULL DEFAULT 'offline' CHECK (state IN ('published','offline','deleted')),
        preview_state text NOT NULL DEFAULT 'pending' CHECK (preview_state IN ('pending','ready','failed','skipped')),
        index_state text NOT NULL DEFAULT 'pending' CHECK (index_state IN ('pending','ready','failed','skipped')),
        updated_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz, deleted_at timestamptz,
        CHECK ((state='deleted') = (deleted_at IS NOT NULL)),
        CHECK (state <> 'published' OR published_at IS NOT NULL),
        CHECK ((kind='file') = (original_id IS NOT NULL)),
        CHECK ((kind='article') = (body IS NOT NULL)),
        CHECK ((kind='link') = (url IS NOT NULL)),
        FOREIGN KEY (tenant_id,original_id) REFERENCES asset,
        FOREIGN KEY (tenant_id,owner_id) REFERENCES account,
        FOREIGN KEY (tenant_id,directory_id) REFERENCES directory,
        FOREIGN KEY (tenant_id,type_id) REFERENCES material_type
    """,
    "attachment": """
        knowledge_id uuid NOT NULL, asset_id uuid NOT NULL,
        purpose text NOT NULL CHECK (purpose IN ('preview','attachment')),
        FOREIGN KEY (tenant_id,knowledge_id) REFERENCES knowledge ON DELETE CASCADE,
        FOREIGN KEY (tenant_id,asset_id) REFERENCES asset,
        UNIQUE (tenant_id,knowledge_id,asset_id,purpose)
    """,
    "knowledge_ref": """
        knowledge_id uuid NOT NULL, directory_id uuid NOT NULL,
        FOREIGN KEY (tenant_id,knowledge_id) REFERENCES knowledge ON DELETE CASCADE,
        FOREIGN KEY (tenant_id,directory_id) REFERENCES directory,
        UNIQUE (tenant_id,knowledge_id,directory_id)
    """,
    "knowledge_tag": """
        knowledge_id uuid NOT NULL, tag_id uuid NOT NULL,
        FOREIGN KEY (tenant_id,knowledge_id) REFERENCES knowledge ON DELETE CASCADE,
        FOREIGN KEY (tenant_id,tag_id) REFERENCES tag,
        UNIQUE (tenant_id,knowledge_id,tag_id)
    """,
    "favorite": """
        account_id uuid NOT NULL, knowledge_id uuid NOT NULL,
        FOREIGN KEY (tenant_id,account_id) REFERENCES account,
        FOREIGN KEY (tenant_id,knowledge_id) REFERENCES knowledge ON DELETE CASCADE,
        UNIQUE (tenant_id,account_id,knowledge_id)
    """,
    "import_batch": """
        actor_id uuid NOT NULL, total integer NOT NULL CHECK (total > 0),
        FOREIGN KEY (tenant_id,actor_id) REFERENCES account
    """,
    "import_item": """
        batch_id uuid NOT NULL, row_no integer NOT NULL CHECK (row_no > 0),
        source_path text NOT NULL, mapping jsonb NOT NULL DEFAULT '{}',
        result text NOT NULL DEFAULT 'pending'
            CHECK (result IN ('pending','created','referenced','replaced','skipped','incomplete','failed')),
        error text, knowledge_id uuid,
        FOREIGN KEY (tenant_id,batch_id) REFERENCES import_batch,
        FOREIGN KEY (tenant_id,knowledge_id) REFERENCES knowledge ON DELETE SET NULL (knowledge_id),
        UNIQUE (tenant_id,batch_id,row_no)
    """,
    "job": """
        knowledge_id uuid NOT NULL, revision integer NOT NULL CHECK (revision > 0),
        kind text NOT NULL, state text NOT NULL DEFAULT 'pending'
            CHECK (state IN ('pending','running','done','failed','cancelled')),
        attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
        max_attempts integer NOT NULL DEFAULT 3 CHECK (max_attempts > 0),
        run_after timestamptz NOT NULL DEFAULT now(), lease_until timestamptz, lease_token uuid, error text,
        CHECK ((state='running') = (lease_until IS NOT NULL AND lease_token IS NOT NULL)),
        FOREIGN KEY (tenant_id,knowledge_id) REFERENCES knowledge ON DELETE CASCADE,
        UNIQUE (tenant_id,knowledge_id,revision,kind)
    """,
    "chunk": """
        knowledge_id uuid NOT NULL, revision integer NOT NULL CHECK (revision > 0),
        ordinal integer NOT NULL CHECK (ordinal >= 0), content text NOT NULL,
        locator jsonb NOT NULL DEFAULT '{}', embedding vector, model text,
        CHECK ((embedding IS NULL) = (model IS NULL)),
        FOREIGN KEY (tenant_id,knowledge_id) REFERENCES knowledge ON DELETE CASCADE,
        UNIQUE (tenant_id,knowledge_id,revision,ordinal)
    """,
    "activity": """
        account_id uuid, knowledge_id uuid, channel text NOT NULL,
        action text NOT NULL CHECK (action IN ('view','download','search')),
        FOREIGN KEY (tenant_id,account_id) REFERENCES account,
        FOREIGN KEY (tenant_id,knowledge_id) REFERENCES knowledge ON DELETE SET NULL (knowledge_id)
    """,
    "audit": """
        actor_id uuid, action text NOT NULL, target_kind text NOT NULL, target_id uuid NOT NULL,
        changes jsonb NOT NULL, FOREIGN KEY (tenant_id,actor_id) REFERENCES account
    """,
    "configuration": """
        namespace text NOT NULL, stage text NOT NULL CHECK (stage IN ('draft','published')),
        settings jsonb NOT NULL, revision integer NOT NULL DEFAULT 1,
        UNIQUE (tenant_id,namespace,stage)
    """,
}


def upgrade():
    op.execute("""CREATE TABLE tenant (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code text UNIQUE NOT NULL,
        name text NOT NULL, enabled boolean NOT NULL DEFAULT true
    )""")
    op.execute("INSERT INTO tenant(code,name) VALUES ('henan','河南')")
    op.execute("GRANT SELECT ON tenant TO knowledge_app")
    op.execute("GRANT SELECT ON alembic_version TO knowledge_app")
    op.execute("CREATE TABLE heartbeat (service text PRIMARY KEY, seen_at timestamptz NOT NULL)")
    op.execute("GRANT SELECT, INSERT, UPDATE ON heartbeat TO knowledge_app")
    for name, fields in TABLES.items():
        op.execute(f"""CREATE TABLE {name} (
            tenant_id uuid NOT NULL REFERENCES tenant,
            id uuid NOT NULL DEFAULT gen_random_uuid(),
            created_at timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY (tenant_id,id), {fields}
        )""")
        op.execute(f"ALTER TABLE {name} ENABLE ROW LEVEL SECURITY")
        op.execute(f"""CREATE POLICY tenant_scope ON {name} TO knowledge_app
            USING (tenant_id = NULLIF(current_setting('app.tenant',true),'')::uuid)""")
        rights = "SELECT, INSERT" if name == "audit" else "SELECT, INSERT, UPDATE, DELETE"
        op.execute(f"GRANT {rights} ON {name} TO knowledge_app")
    op.execute("CREATE INDEX knowledge_listing ON knowledge (tenant_id,state,directory_id,updated_at DESC)")
    op.execute("CREATE INDEX ref_lookup ON knowledge_ref (tenant_id,directory_id)")
    op.execute("CREATE INDEX file_lookup ON asset (tenant_id,checksum)")
    op.execute("CREATE INDEX job_queue ON job (tenant_id,state,run_after)")
    op.execute("CREATE INDEX activity_time ON activity (tenant_id,action,created_at DESC)")
    op.execute("CREATE INDEX audit_time ON audit (tenant_id,created_at DESC)")
    op.execute("CREATE INDEX chunk_search ON chunk USING gin(to_tsvector('simple',content))")


def downgrade():
    for name in reversed(TABLES):
        op.execute(f"DROP TABLE {name}")
    op.execute("DROP TABLE heartbeat, tenant")
    op.execute("REVOKE SELECT ON alembic_version FROM knowledge_app")
