"""Explicit, local-only sample data. Never overwrite an existing workspace."""

import os

from sqlalchemy import text

from app.db import database, set_tenant

INDUSTRIES = {
    "公安": ("执法办案", "智慧警务", "社会治理", "警务实战"),
    "文教卫": ("普教", "智慧医疗", "高教", "文旅"),
    "政企": ("数字政府", "智慧园区", "企业服务"),
    "交通": ("智慧高速", "城市交通", "轨道交通"),
}


def seed():
    engine = database()
    try:
        _seed(engine)
    finally:
        engine.dispose()


def _seed(engine):
    if os.getenv("LOCAL_IDENTITIES") != "1":
        raise SystemExit("Local identities disabled")
    with engine.begin() as conn:
        tid = conn.scalar(text("SELECT id FROM tenant WHERE code='henan' AND enabled"))
        set_tenant(conn, tid)
        conn.execute(text("SELECT version FROM access_revision FOR UPDATE"))
        if conn.scalar(
            text("SELECT EXISTS(SELECT FROM account UNION ALL SELECT FROM directory)")
        ):
            print("已有账号或目录，跳过示例数据。")
            return

        nodes = {}

        def add(kind, names, parent=None):
            for i, name in enumerate(names):
                nodes[name] = conn.scalar(
                    text("""
                    INSERT INTO directory(tenant_id,parent_id,kind,name,position)
                    VALUES (:t,:p,:k,:n,:i) RETURNING id
                """),
                    {"t": tid, "p": nodes.get(parent), "k": kind, "n": name, "i": i},
                )

        add("industry", INDUSTRIES)
        for group, items in INDUSTRIES.items():
            add("business", items, group)
        add("folder", ["标准方案", "配置清单", "地市案例", "政策文件"], "执法办案")
        add("folder", ["郑州", "洛阳"], "地市案例")
        add("common", ["模板库", "招投标资料", "资质", "避坑指南"])
        for oa, name, group, role, scope in [
            ("liming", "李明", "公安", "admin", None),
            ("zhangwei", "张伟", "公安", "directory", "公安"),
            ("wangxue", "王雪", "公安", "file", "执法办案"),
            ("zhaochen", "赵晨", "文教卫", None, None),
        ]:
            uid = conn.scalar(
                text("""
                INSERT INTO account(tenant_id,oa_id,display_name) VALUES (:t,:oa,:n) RETURNING id
            """),
                {"t": tid, "oa": oa, "n": name},
            )
            conn.execute(
                text("""
                INSERT INTO membership(tenant_id,account_id,industry_id) VALUES (:t,:a,:i)
            """),
                {"t": tid, "a": uid, "i": nodes[group]},
            )
            if role:
                conn.execute(
                    text("""
                    INSERT INTO role_grant(tenant_id,account_id,role,directory_id)
                    VALUES (:t,:a,:r,:d)
                """),
                    {"t": tid, "a": uid, "r": role, "d": nodes.get(scope)},
                )
        print("已初始化本地示例。")


if __name__ == "__main__":
    seed()
