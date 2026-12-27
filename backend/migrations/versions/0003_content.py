"""Material types and retrieval indexes."""

from alembic import op

revision = "0003"
down_revision = "0002"


def upgrade():
    op.execute("""INSERT INTO material_type(tenant_id,name,position)
        SELECT tenant.id,v.name,v.pos FROM tenant CROSS JOIN
        (VALUES ('解决方案',1),('软硬件配单',2),('项目案例',3),('政策与机会点',4),
        ('文件模板',5),('资质材料',6),('经验总结',7)) v(name,pos)
        ON CONFLICT DO NOTHING""")
    op.execute(
        "CREATE INDEX personal_activity ON activity(tenant_id, account_id, created_at DESC)"
    )
    op.execute(
        "CREATE INDEX import_owner ON import_batch(tenant_id,actor_id,created_at DESC)"
    )
    op.execute(
        "CREATE INDEX preview_asset ON attachment(tenant_id,knowledge_id,purpose)"
    )
    op.execute(
        "ALTER TABLE knowledge ADD COLUMN featured integer, ADD COLUMN pinned boolean NOT NULL DEFAULT false"
    )
    op.execute("ALTER TABLE activity ADD COLUMN query text")
    op.execute("ALTER TABLE attachment ADD COLUMN revision integer NOT NULL DEFAULT 1")


def downgrade():
    op.execute("ALTER TABLE attachment DROP COLUMN revision")
    op.execute("ALTER TABLE activity DROP COLUMN query")
    op.execute("ALTER TABLE knowledge DROP COLUMN featured, DROP COLUMN pinned")
    op.execute("DROP INDEX personal_activity,import_owner,preview_asset")
    # Keep user-modifiable types and their references on rollback.
