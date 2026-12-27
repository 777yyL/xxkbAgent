"""One-time, server-local bootstrap of the first verified OA administrator."""

import argparse
import re

from sqlalchemy import text

from app.access import tenant

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("oa_id")
    parser.add_argument("name")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-zA-Z0-9._@-]{1,80}", args.oa_id) or not args.name.strip():
        parser.error("Invalid account")
    with tenant() as (c, tid):
        c.execute(text("SELECT version FROM access_revision FOR UPDATE"))
        if c.scalar(text("SELECT count(*) FROM account")):
            raise SystemExit("已有人员，拒绝初始化。")
        key = c.scalar(
            text(
                "INSERT INTO account(tenant_id,oa_id,display_name) VALUES (:t,:o,:n) RETURNING id"
            ),
            {"t": tid, "o": args.oa_id, "n": args.name},
        )
        c.execute(
            text(
                "INSERT INTO role_grant(tenant_id,account_id,role) VALUES (:t,:k,'admin')"
            ),
            {"t": tid, "k": key},
        )
