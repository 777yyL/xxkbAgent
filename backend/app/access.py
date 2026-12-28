"""Small tenant directory snapshot. All writes serialize on the tenant revision row."""

import base64
import hashlib
import json
import os
import secrets
from contextlib import contextmanager
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.db import database, set_tenant
from app.models import secret

router = APIRouter(prefix="/api")
engine = database()


def require(condition, message="当前账号无此操作权限", status=403):
    if not condition:
        raise HTTPException(status, message)


def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


@contextmanager
def local():
    require(
        os.getenv("LOCAL_IDENTITIES") == "1", "本地身份未开启，等待企业登录接入。", 403
    )
    with tenant() as ctx:
        yield ctx


@contextmanager
def tenant():
    with engine.begin() as conn:
        tid = conn.scalar(text("SELECT id FROM tenant WHERE code='henan' AND enabled"))
        require(tid, "当前省份未启用")
        set_tenant(conn, tid)
        yield conn, tid


@router.get("/local/users")
def identities():
    with local() as (conn, _):
        return (
            conn.execute(
                text("""
            SELECT id,oa_id,display_name,
                ARRAY(SELECT DISTINCT role FROM role_grant WHERE account_id=a.id ORDER BY role) AS roles
            FROM account a WHERE enabled ORDER BY created_at,oa_id
        """)
            )
            .mappings()
            .all()
        )


@router.post("/local/login/{account}")
def login(account: UUID):
    with local() as (conn, tid):
        require(
            conn.scalar(
                text("SELECT enabled FROM account WHERE id=:a FOR SHARE"),
                {"a": account},
            ),
            "账号不存在或已停用",
        )
        return issue(conn, tid, account, "local")


@router.post("/oa/session")
def oa_session(request: Request):
    key = secret("oa_gateway_key")
    require(
        os.getenv("LOCAL_IDENTITIES") != "1"
        and key
        and secrets.compare_digest(key, request.headers.get("x-gateway-key", "")),
        "等待企业登录网关",
        401,
    )
    with tenant() as (conn, tid):
        uid = conn.scalar(
            text("SELECT id FROM account WHERE oa_id=:oa AND enabled FOR SHARE"),
            {"oa": request.headers.get("x-oa-id", "")},
        )
        require(uid, "账号未开通或已停用")
        return issue(conn, tid, uid, "oa")


def issue(conn, tid, account, mode):
    token = mode + "." + secrets.token_urlsafe(32)
    conn.execute(text("DELETE FROM access_session WHERE expires_at<=now()"))
    conn.execute(
        text("""
            INSERT INTO access_session(tenant_id,digest,account_id,expires_at)
            VALUES (:t,:d,:a,now()+interval '8 hours')
        """),
        {"t": tid, "d": digest(token), "a": account},
    )
    return {"token": token}


def rows(conn, stmt, **params):
    return [dict(row) for row in conn.execute(text(stmt), params).mappings()]


class Scope:
    def __init__(self, conn, tid, actor):
        self.conn, self.tid, self.actor = conn, tid, actor
        self.nodes = {
            n["id"]: n
            for n in rows(
                conn,
                """
            SELECT id,name,kind,parent_id,enabled,position FROM directory
            ORDER BY position,created_at,name,id
        """,
            )
        }
        self.grants = rows(conn, "SELECT account_id,role,directory_id FROM role_grant")
        self.mine = [g for g in self.grants if g["account_id"] == actor]
        self.admin = any(g["role"] == "admin" for g in self.mine)

    def path(self, key):
        chain = []
        while key is not None:
            require(key in self.nodes, "目录不存在或已删除", 404)
            require(key not in chain, "目录存在循环", 409)
            chain.append(key)
            key = self.nodes[key]["parent_id"]
        return chain

    def active(self, key):
        return all(self.nodes[i]["enabled"] for i in self.path(key))

    def allows(self, key, role="directory"):
        path = self.path(key)
        return (
            self.admin
            or self.active(key)
            and any(
                g["directory_id"] in path
                and (role == "file" or g["role"] == "directory")
                for g in self.mine
            )
        )

    def children(self, key, kind):
        return [
            i
            for i, n in self.nodes.items()
            if n["parent_id"] == key and n["kind"] == kind
        ]

    def audit(self, action, kind, key, before, after):
        self.conn.execute(
            text("""
            INSERT INTO audit(tenant_id,actor_id,action,target_kind,target_id,changes)
            VALUES (:t,:a,:action,:kind,:key,CAST(:changes AS jsonb))
        """),
            {
                "t": self.tid,
                "a": self.actor,
                "action": action,
                "kind": kind,
                "key": key,
                "changes": json.dumps({"before": before, "after": after}, default=str),
            },
        )
        if kind in ("account", "directory"):
            self.conn.execute(
                text("SELECT pg_notify('hn_access', :tenant)"), {"tenant": str(self.tid)}
            )
        return self.conn.scalar(
            text("UPDATE access_revision SET version=version+1 RETURNING version")
        )


@contextmanager
def workspace(request, version=None, *, write=False):
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    require(scheme == "Bearer" and token, "请先登录", 401)
    local_mode = os.getenv("LOCAL_IDENTITIES") == "1"
    require(token.startswith("local." if local_mode else "oa."), "请重新登录", 401)
    try:
        with tenant() as (conn, tid):
            lock = "FOR UPDATE" if write or version is not None else "FOR SHARE"
            current = conn.scalar(text("SELECT version FROM access_revision " + lock))
            actor = conn.scalar(
                text("""
                SELECT a.id FROM access_session s JOIN account a
                ON (a.tenant_id,a.id)=(s.tenant_id,s.account_id)
                WHERE s.digest=:d AND s.expires_at>now() AND a.enabled
            """),
                {"d": digest(token)},
            )
            require(actor, "登录已失效或账号已停用，请重新登录", 401)
            require(
                version is None or version == current,
                "权限或目录已更新，请刷新后重试",
                409,
            )
            yield Scope(conn, tid, actor), current
    except IntegrityError as exc:
        raise HTTPException(409, "同级名称、OA 账号或授权重复，或条目仍有关联") from exc


@router.post("/logout")
def logout(request: Request):
    with workspace(request) as (scope, _):
        scope.conn.execute(
            text("DELETE FROM access_session WHERE digest=:d"),
            {"d": digest(request.headers["authorization"].split(" ", 1)[1])},
        )
    return {"ok": True}


@router.get("/workspace")
def snapshot(request: Request):
    with workspace(request) as (s, v):
        accounts = rows(
            s.conn,
            """
            SELECT id,display_name,oa_id,enabled FROM account
            WHERE :admin OR id=:actor ORDER BY oa_id
        """,
            admin=s.admin,
            actor=s.actor,
        )
        groups = rows(s.conn, "SELECT account_id,industry_id FROM membership")
        for a in accounts:
            a["industries"] = [
                m["industry_id"] for m in groups if m["account_id"] == a["id"]
            ]
            a["grants"] = [
                {"role": g["role"], "directory_id": g["directory_id"]}
                for g in s.grants
                if g["account_id"] == a["id"]
            ]
        covers = s.conn.scalar(
            text("SELECT settings FROM configuration WHERE namespace='covers' AND stage='published'")
        ) or {}
        nodes = []
        for key, n in s.nodes.items():
            active = s.active(key)
            if s.admin or active:
                nodes.append(
                    dict(
                        n,
                        active=active,
                        cover=covers.get(str(key)),
                        manage=s.allows(key),
                        files=s.allows(key, "file"),
                    )
                )
        return {
            "version": v,
            "actor": s.actor,
            "admin": s.admin,
            "accounts": accounts,
            "nodes": nodes,
        }


@router.get("/audit")
def audit(request: Request):
    with workspace(request) as (s, _):
        require(s.admin)
        return rows(
            s.conn,
            """
            SELECT a.id, a.action, a.target_kind, a.target_id, a.changes, a.created_at, u.display_name
            FROM audit a LEFT JOIN account u ON u.tenant_id=a.tenant_id AND u.id=a.actor_id
            ORDER BY a.created_at DESC LIMIT 100
        """,
        )


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class IndustryCover(Input):
    version: int
    id: UUID
    icon: int = Field(ge=0, le=3)
    description: str = Field(max_length=48)
    image: str | None = Field(default=None, max_length=90000)


@router.post("/industry-cover")
def industry_cover(request: Request, body: IndustryCover):
    with workspace(request, body.version) as (s, _):
        require(s.admin)
        node = s.nodes.get(body.id)
        require(node and node["kind"] == "industry", "请选择行业", 422)
        covers = s.conn.scalar(
            text("SELECT settings FROM configuration WHERE namespace='covers' AND stage='published'")
        ) or {}
        key = str(body.id)
        previous = covers.get(key)
        covers[key] = body.model_dump(include={"icon", "description"})
        if body.image:
            try:
                raw = base64.b64decode(body.image, validate=True)
            except ValueError:
                raise HTTPException(422, "图片数据无效")
            require(raw.startswith(bytes([255, 216, 255])) and raw.endswith(bytes([255, 217])),
                    "请使用 JPEG 封面", 422)
            covers[key]["image"] = body.image
        elif "image" not in body.model_fields_set and previous and previous.get("image"):
            covers[key]["image"] = previous["image"]
        s.conn.execute(
            text("""
            INSERT INTO configuration(tenant_id,namespace,stage,settings)
            VALUES (:t,'covers','published',CAST(:data AS jsonb))
            ON CONFLICT(tenant_id,namespace,stage) DO UPDATE
            SET settings=excluded.settings,revision=configuration.revision+1
            """),
            {"t": s.tid, "data": json.dumps(covers)},
        )
        s.audit(
            "更新行业封面", "configuration", body.id,
            {"title": node["name"], **{k:v for k,v in previous.items() if k != "image"}} if previous else None,
            {"title": node["name"], **{k:v for k,v in covers[key].items() if k != "image"}},
        )
        return {"ok": True}


class Grant(Input):
    role: Literal["admin", "directory", "file"]
    directory_id: UUID | None = None


class Account(Input):
    version: int
    id: UUID | None = None
    display_name: str = Field(min_length=1, max_length=50)
    oa_id: str = Field(pattern=r"^[a-zA-Z0-9._@-]{1,80}$")
    enabled: bool
    industries: list[UUID]
    grants: list[Grant]


@router.post("/accounts")
def save_account(body: Account, request: Request):
    with workspace(request, body.version) as (s, _):
        require(s.admin)
        for key in body.industries:
            require(
                s.nodes.get(key, {}).get("kind") == "industry", "请选择有效行业", 422
            )
        seen = set()
        for g in body.grants:
            pair = (g.role, g.directory_id)
            require(pair not in seen, "同一范围存在重复授权", 409)
            seen.add(pair)
            require(
                (g.role == "admin" and g.directory_id is None)
                or (g.role != "admin" and g.directory_id in s.nodes),
                "授权范围无效",
                422,
            )
        args = {
            "t": s.tid,
            "a": body.id,
            "oa": body.oa_id,
            "name": body.display_name,
            "enabled": body.enabled,
        }
        before = None
        if body.id:
            old = rows(
                s.conn,
                "SELECT display_name,oa_id,enabled FROM account WHERE id=:a",
                a=body.id,
            )
            require(old, "账号不存在", 404)
            before = old[0]
            require(before["oa_id"] == body.oa_id, "OA 账号不可变更", 422)
            before["grants"] = [g for g in s.grants if g["account_id"] == body.id]
            before["industries"] = list(
                s.conn.scalars(
                    text("SELECT industry_id FROM membership WHERE account_id=:a"), args
                )
            )
            s.conn.execute(
                text(
                    "UPDATE account SET display_name=:name,enabled=:enabled WHERE id=:a"
                ),
                args,
            )
            for table in ("membership", "role_grant"):
                s.conn.execute(text(f"DELETE FROM {table} WHERE account_id=:a"), args)
            if not body.enabled:
                s.conn.execute(
                    text("DELETE FROM access_session WHERE account_id=:a"), args
                )
        else:
            args["a"] = s.conn.scalar(
                text("""
                INSERT INTO account(tenant_id,oa_id,display_name,enabled)
                VALUES (:t,:oa,:name,:enabled) RETURNING id
            """),
                args,
            )
        for key in body.industries:
            s.conn.execute(
                text("""
                INSERT INTO membership(tenant_id,account_id,industry_id) VALUES (:t,:a,:i)
            """),
                dict(args, i=key),
            )
        for g in body.grants:
            s.conn.execute(
                text("""
                INSERT INTO role_grant(tenant_id,account_id,role,directory_id)
                VALUES (:t,:a,:role,:directory_id)
            """),
                dict(args, **g.model_dump()),
            )
        require(
            s.conn.scalar(
                text("""
            SELECT EXISTS(SELECT FROM role_grant r JOIN account a
            ON a.id=r.account_id AND a.tenant_id=r.tenant_id WHERE r.role='admin' AND a.enabled)
        """)
            ),
            "请先指定另一名已启用的省级管理员",
            409,
        )
        v = s.audit(
            "更新人员与权限" if body.id else "新增人员",
            "account",
            args["a"],
            before,
            body.model_dump(exclude={"version"}),
        )
        return {"id": args["a"], "version": v}


class Directory(Input):
    version: int
    action: Literal["create", "rename", "move", "delete", "up", "down", "toggle"]
    id: UUID | None = None
    kind: Literal["industry", "business", "common", "folder"] | None = None
    parent_id: UUID | None = None
    name: str = Field(default="", max_length=64, pattern=r"^[^/\x00-\x1f]*$")
    preview: bool = False


def check_parent(s, kind, parent):
    allowed = {
        "industry": {None},
        "business": {"industry"},
        "common": {None},
        "folder": {"business", "common", "folder"},
    }
    if parent is not None:
        require(parent in s.nodes and s.active(parent), "目标目录无效或已停用", 422)
    require(
        kind in allowed and s.nodes.get(parent, {}).get("kind") in allowed[kind],
        "行业下只能建立业务，业务或通用目录下可建子目录",
        422,
    )
    require(s.admin or (kind == "folder" and s.allows(parent)))


def impact(s, key, target):
    subtree = [i for i in s.nodes if key in s.path(i)]
    docs = s.conn.scalar(
        text("""
        SELECT count(*) FROM knowledge k WHERE directory_id=ANY(:ids) OR EXISTS (
            SELECT FROM knowledge_ref r WHERE r.knowledge_id=k.id AND r.directory_id=ANY(:ids))
    """),
        {"ids": subtree},
    )

    names = (
        {
            r["id"]: r["display_name"]
            for r in rows(s.conn, "SELECT id,display_name FROM account WHERE enabled")
        }
        if s.admin
        else {}
    )

    def inherited(parent):
        chain = s.path(parent)
        return [
            {
                "source": s.nodes[g["directory_id"]]["name"],
                "role": g["role"],
                "name": names.get(g["account_id"]),
            }
            for g in s.grants
            if g["directory_id"] in chain and (not s.admin or g["account_id"] in names)
        ]

    return {
        "children": len(subtree) - 1,
        "documents": docs,
        "before": inherited(s.nodes[key]["parent_id"]),
        "after": inherited(target),
    }


@router.post("/directories")
def change_directory(body: Directory, request: Request):
    with workspace(request, body.version) as (s, _):
        key, target, action = body.id, body.parent_id, body.action
        node = s.nodes.get(key)
        require(
            not body.preview or action in ("move", "delete", "toggle"),
            "该操作不支持预览",
            422,
        )
        if action in ("create", "rename"):
            require(body.name, "名称不能为空", 422)
        if action == "create":
            check_parent(s, body.kind, target)
            key = s.conn.scalar(
                text("""
                INSERT INTO directory(tenant_id,name,kind,parent_id,position)
                VALUES (:t,:n,:k,:p,:pos) RETURNING id
            """),
                {
                    "t": s.tid,
                    "n": body.name,
                    "k": body.kind,
                    "p": target,
                    "pos": max((n["position"] for n in s.nodes.values()), default=-1)
                    + 1,
                },
            )
        else:
            require(node, "目录不存在", 404)
            parent, kind = node["parent_id"], node["kind"]
            require(s.admin or (kind == "folder" and s.active(key) and s.allows(key)))
            if action == "rename":
                s.conn.execute(
                    text("UPDATE directory SET name=:name WHERE id=:id"),
                    {"name": body.name, "id": key},
                )
            elif action in ("up", "down"):
                require(s.allows(parent))
                ids = s.children(parent, kind)
                i = ids.index(key)
                j = i + (1 if action == "down" else -1)
                require(0 <= j < len(ids), "已到达排序边界", 422)
                ids[i], ids[j] = ids[j], ids[i]
                s.conn.execute(
                    text("UPDATE directory SET position=:p WHERE id=:k"),
                    [{"p": p, "k": k} for p, k in enumerate(ids)],
                )
            else:
                if action == "move":
                    require(kind == "folder" and s.allows(parent))
                    check_parent(s, kind, target)
                    require(
                        key not in s.path(target) and parent != target,
                        "无法移至自身、下级或原位置",
                        422,
                    )
                affected = impact(s, key, target)
                if body.preview:
                    return affected
                if action == "move":
                    s.conn.execute(
                        text(
                            "UPDATE directory SET parent_id=:p,position=:pos WHERE id=:k"
                        ),
                        {
                            "p": target,
                            "pos": max(
                                (n["position"] for n in s.nodes.values()), default=-1
                            )
                            + 1,
                            "k": key,
                        },
                    )
                elif action == "toggle":
                    require(s.admin)
                    require(
                        not node["enabled"] or not affected["documents"],
                        "请先迁移关联资料",
                        409,
                    )
                    s.conn.execute(
                        text("UPDATE directory SET enabled=NOT enabled WHERE id=:k"),
                        {"k": key},
                    )
                else:
                    require(s.allows(parent))
                    require(
                        not any((affected["children"], affected["documents"])),
                        "目录非空，请先迁移下级目录、资料和引用",
                        409,
                    )
                    require(
                        not any(g["directory_id"] == key for g in s.grants),
                        "请先撤销该范围的直接授权",
                        409,
                    )
                    require(
                        not s.conn.scalar(
                            text(
                                "SELECT count(*) FROM membership WHERE industry_id=:k"
                            ),
                            {"k": key},
                        ),
                        "请先调整人员行业归属",
                        409,
                    )
                    s.conn.execute(
                        text("DELETE FROM directory WHERE id=:k"), {"k": key}
                    )
        saved = rows(
            s.conn,
            "SELECT name,parent_id,position,kind,enabled FROM directory WHERE id=:k",
            k=key,
        )
        label = {
            "create": "新增",
            "rename": "重命名",
            "move": "移动",
            "up": "上移",
            "down": "下移",
            "toggle": "停用" if node and node["enabled"] else "启用",
            "delete": "删除",
        }[action]
        kind = node["kind"] if node else body.kind
        label += {
            "industry": "行业",
            "business": "业务",
            "common": "通用目录",
            "folder": "目录",
        }[kind]
        return {
            "id": key,
            "version": s.audit(
                label, "directory", key, node, saved[0] if saved else None
            ),
        }
