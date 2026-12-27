"""Tenant-scoped read-only tools and independent draft/published client settings."""

import base64
import io
import json
import secrets
import time
import zipfile
from pathlib import PurePosixPath
from urllib.error import HTTPError, URLError
from urllib.parse import quote

from fastapi import APIRouter, Request, Response, UploadFile
from pydantic import Field, HttpUrl

from app.access import Input, Scope, require, tenant, workspace
from app.content import execute
from app.models import post, secret, setting
from app.search import Query, search

router = APIRouter(prefix="/api")


class Guide(Input):
    skill: bool = True
    mcp: bool = True
    identifier: str = Field(
        default="henan_knowledge", pattern=r"^[a-zA-Z][a-zA-Z0-9_-]{0,63}$"
    )
    address: HttpUrl = HttpUrl("https://example.invalid/api/mcp")
    prompt: str = Field(default="查找执法办案方案与配单", min_length=1, max_length=300)
    hiwork: str = Field(
        default="联系管理员确认河南工作区权限及 MaaS 同步状态。",
        min_length=1,
        max_length=1000,
    )
    workbuddy: str = Field(
        default="在工具配置中导入已授权的服务，打开新会话验证。",
        min_length=1,
        max_length=1000,
    )
    other: str = Field(
        default="将配置合并到客户端已有工具列表，凭据由管理员单独分发。",
        min_length=1,
        max_length=1000,
    )


def config(s, stage, namespace="agent"):
    return execute(
        s,
        "SELECT settings FROM configuration WHERE namespace=:n AND stage=:st",
        n=namespace,
        st=stage,
    ).scalar()


def put(s, stage, data, namespace="agent"):
    execute(
        s,
        """INSERT INTO configuration(tenant_id,namespace,stage,settings)
        VALUES (:t,:n,:st,CAST(:d AS jsonb)) ON CONFLICT(tenant_id,namespace,stage)
        DO UPDATE SET settings=excluded.settings,revision=configuration.revision+1""",
        n=namespace,
        st=stage,
        d=json.dumps(data),
    )


def validate(g):
    url = g.address
    require(
        url.scheme == "https"
        and not any((url.username, url.password, url.query, url.fragment)),
        "请使用不含凭据、参数和锚点的 HTTPS 地址",
        422,
    )


@router.get("/agent")
def guide(request: Request, draft: bool = False):
    with workspace(request) as (s, _):
        if draft:
            require(s.admin)
        pending = config(s, "draft") if draft else None
        values = pending or config(s, "published") or Guide().model_dump(mode="json")
        package = skill_config(s, draft)
        if not s.admin and not values["mcp"]:
            values.pop("address", None)
        return {
            "values": values,
            "pending": bool(pending),
            "custom": bool(package),
            "package_name": package["name"] if package else "henan-knowledge.zip",
            "enabled": bool(secret("mcp_token")),
            "sync": bool(setting("REPOSITORY_URL")),
        }


def check_mcp(address):
    start = time.monotonic()
    stage = "初始化"
    tools = []
    try:

        def rpc(method, params):
            data = post(
                address,
                {"jsonrpc": "2.0", "method": method, "id": 1, "params": params},
                secret("mcp_token"),
                5,
            )
            return data["result"]

        rpc(
            "initialize",
            {
                "protocolVersion": "2025-03-26",
                "capabilities": {},
                "clientInfo": {"name": "henan", "version": "1"},
            },
        )
        stage = "工具发现"
        entries = rpc("tools/list", {})["tools"]
        if not isinstance(entries, list) or not all(
            isinstance(t, dict) and isinstance(t.get("name"), str) and t["name"].strip()
            for t in entries
        ):
            raise ValueError("Invalid tool list")
        tools = [{"name": t["name"]} for t in entries]
        status = "连接成功" if tools else "已连接，无可用工具"
    except HTTPError as exc:
        status = f"授权失败 HTTP {exc.code}" if exc.code in (401, 403) else f"HTTP {exc.code}"
    except URLError as exc:
        status = "连接超时" if isinstance(exc.reason, TimeoutError) else "服务不可用"
    except TimeoutError:
        status = "连接超时"
    except (
        OSError,
        ValueError,
        TypeError,
        KeyError,
        IndexError,
        AttributeError,
        ArithmeticError,
    ):
        status = "服务不可用或响应格式错误"
    return {
        "stage": stage,
        "status": status,
        "tools": tools,
        "ms": int((time.monotonic() - start) * 1000),
    }


@router.post("/agent/{action}")
def manage(action: str, body: Guide, request: Request):
    validate(body)
    with workspace(request, write=True) as (s, _):
        require(s.admin)
        values = body.model_dump(mode="json")
        if action == "test":
            require(
                str(body.address) == setting("MCP_TEST_URL"),
                "地址未列入服务器测试白名单",
                403,
            )
            return check_mcp(str(body.address))
        if action == "save":
            put(s, "draft", values)
        elif action in ("discard", "publish"):
            if action == "publish":
                require(config(s, "draft") == values, "请先保存当前草稿", 409)
                put(s, "published", values)
                if package := config(s, "draft", "skill"):
                    put(s, "published", package, "skill")
            execute(
                s,
                "DELETE FROM configuration WHERE stage='draft' AND namespace IN ('agent','skill')",
            )
        elif action in ("sync-skill", "sync-mcp"):
            require(setting("REPOSITORY_URL"), "尚未配置企业仓库接口", 503)
            live = config(s, "published")
            require(live, "请先发布配置", 409)
            payload = {"kind": action[5:], "settings": live}
            if action == "sync-skill":
                payload["package"] = base64.b64encode(package_bytes(s, False)).decode()
            try:
                receipt = post(
                    setting("REPOSITORY_URL"), payload, secret("repository_key")
                )
                require(isinstance(receipt, dict) and receipt, "缺少仓库回执，状态待确认", 502)
                require(receipt.get("kind", action[5:]) == action[5:], "回执对象不匹配，状态待确认", 502)
                s.audit("Agent " + action, "configuration", s.tid, None, {"title": live["identifier"]})
                return receipt
            except (
                OSError,
                ValueError,
                TypeError,
                KeyError,
                IndexError,
                AttributeError,
                ArithmeticError,
            ):
                raise HTTPException(502, "企业仓库没有返回有效回执")
        else:
            raise HTTPException(404)
        s.audit(
            "Agent " + action, "configuration", s.tid, None, {"title": body.identifier}
        )
        return {"ok": True}


from fastapi import HTTPException


@router.put("/skill")
def upload(request: Request, file: UploadFile):
    with workspace(request, write=True) as (s, _):
        require(s.admin)
        raw = file.file.read(5 * 1024**2 + 1)
        require(
            len(raw) <= 5 * 1024**2 and (file.filename or "").lower().endswith(".zip")
            and not any(ch in file.filename for ch in "/\\\r\n"),
            "请选择 5 MB 以内 ZIP",
            422,
        )
        try:
            with zipfile.ZipFile(io.BytesIO(raw)) as z:
                require(
                    sum(i.file_size for i in z.infolist()) <= 20 * 1024**2
                    and all(
                        not i.filename.startswith("/")
                        and ".." not in PurePosixPath(i.filename).parts
                        and "\\" not in i.filename
                        and (i.external_attr >> 28) != 10
                        for i in z.infolist()
                    ),
                    "压缩包不符合要求",
                    422,
                )
                require(
                    z.read("SKILL.md").strip() and z.testzip() is None,
                    "缺少有效 SKILL.md",
                    422,
                )
        except (RuntimeError, zipfile.BadZipFile, KeyError):
            raise HTTPException(422, "ZIP 无效或根目录缺少 SKILL.md")
        put(
            s,
            "draft",
            {"data": base64.b64encode(raw).decode(), "name": file.filename},
            "skill",
        )
        if not config(s, "draft"):
            put(s, "draft", config(s, "published") or Guide().model_dump(mode="json"))
        return {"ok": True}


def skill_config(s, draft):
    return (config(s, "draft", "skill") if draft else None) or config(
        s, "published", "skill"
    )


def package_bytes(s, draft):
    saved = skill_config(s, draft)
    if saved:
        return base64.b64decode(saved["data"])
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w") as z:
        z.writestr(
            zipfile.ZipInfo("SKILL.md"),
            "---\nname: henan-knowledge\ndescription: 河南行销资料只读查询\n---\n调用已授权 MCP 工具 search_knowledge 查询本省已发布资料，列出标题和来源。无证据时明确提示，不推断产品参数。",
        )
    return out.getvalue()


@router.get("/skill")
def skill(request: Request, draft: bool = False):
    with workspace(request) as (s, _):
        if draft:
            require(s.admin)
        require(draft or (config(s, "published") or {}).get("skill", True))
        package = skill_config(s, draft)
        name = package["name"] if package else "henan-knowledge.zip"
        return Response(
            package_bytes(s, draft), media_type="application/zip",
            headers={"Content-Disposition": "attachment; filename*=UTF-8''" + quote(name, safe="")},
        )


@router.post("/mcp")
def mcp(request: Request, body: dict):
    token = secret("mcp_token")
    require(
        token
        and secrets.compare_digest(
            request.headers.get("authorization", ""), "Bearer " + token
        ),
        "未授权",
        401,
    )
    method = body.get("method")
    msg = {"jsonrpc": "2.0", "id": body.get("id")}
    if method == "notifications/initialized":
        return Response(status_code=202)
    if method == "initialize":
        result = {
            "protocolVersion": "2025-03-26",
            "capabilities": {"tools": {}},
            "serverInfo": {"name": "henan", "version": "1"},
        }
    elif method == "ping":
        result = {}
    elif method == "tools/list":
        result = {
            "tools": [
                {
                    "name": "search_knowledge",
                    "description": "检索河南已发布行销知识",
                    "inputSchema": {
                        "type": "object",
                        "properties": {"q": {"type": "string"}},
                        "required": ["q"],
                    },
                }
            ]
        }
    elif (
        method == "tools/call"
        and body.get("params", {}).get("name") == "search_knowledge"
    ):
        q = body["params"].get("arguments", {}).get("q")
        require(isinstance(q, str) and 0 < len(q.strip()) <= 500, "请输入查询词", 422)
        with tenant() as (conn, tid):
            hits = search(Scope(conn, tid, None), Query(q=q))["items"][:10]
            result = {
                "content": [
                    {
                        "type": "text",
                        "text": json.dumps(
                            [
                                {
                                    "title": x["title"],
                                    "excerpt": x["excerpt"],
                                    "url": setting("PORTAL_URL").rstrip("/")
                                    + "/?item="
                                    + str(x["id"]),
                                }
                                for x in hits
                            ],
                            ensure_ascii=False,
                        ),
                    }
                ]
            }
    else:
        return dict(msg, error={"code": -32601, "message": "Method not found"})
    return dict(msg, result=result)
