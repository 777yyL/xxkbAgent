"""Portal catalogue, maintenance and import. All requests recheck the active account."""

import codecs
import hashlib
import json
import mimetypes
import re
import tempfile
import zipfile
from datetime import timedelta
from pathlib import Path
from typing import Literal
from urllib.parse import quote
from uuid import UUID, uuid4

from fastapi import APIRouter, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from pydantic import Field, HttpUrl, ValidationError
from sqlalchemy import text
from starlette.background import BackgroundTask

from app.access import Input, require, rows, workspace

router = APIRouter(prefix="/api")
ROOT = Path("/data")
OFFICE = {
    ".docx": "word/document.xml",
    ".xlsx": "xl/workbook.xml",
    ".pptx": "ppt/presentation.xml",
}
IMAGES = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".tif", ".tiff"}


def execute(s, stmt, **kw):
    return s.conn.execute(text(stmt), dict(t=s.tid, u=s.actor, **kw))


def recycle_days(s):
    settings = execute(
        s,
        "SELECT settings FROM configuration WHERE namespace='recycle' AND stage='published'",
    ).scalar() or {}
    try:
        return max(1, min(3650, int(settings.get("days", 30))))
    except (TypeError, ValueError, AttributeError):
        return 30


def writable(s, key):
    require(
        key in s.nodes
        and s.nodes[key]["kind"] != "industry"
        and s.active(key)
        and s.allows(key, "file"),
        "请选择有维护权限的有效业务或目录",
    )


def get(s, key, edit=False):
    row = execute(s, "SELECT * FROM knowledge WHERE id=:k", k=key).mappings().first()
    require(row, "资料不存在", 404)
    if edit:
        writable(s, row.directory_id)
    else:
        require(
            row.state == "published" and s.active(row.directory_id),
            "资料已下架或不存在",
            404,
        )
    return row


def activity(s, key, action, query=None):
    execute(
        s,
        """INSERT INTO activity(tenant_id,account_id,knowledge_id,action,channel,query)
        VALUES (:t,:u,:k,:a,'web',:q)""",
        k=key,
        a=action,
        q=query,
    )


def catalogue(s, manage=False, include_unavailable=False):
    result = []
    days = recycle_days(s)
    records = rows(
        s.conn,
        """
        SELECT k.id,k.title,k.summary,k.directory_id,k.type_id,k.kind,k.state,k.revision,
            k.preview_state,k.index_state,k.created_at,k.updated_at,k.published_at,k.deleted_at,
            k.featured,k.pinned,a.filename,a.size_bytes,m.name AS type,p.display_name AS owner,
            COALESCE(a.created_at > (SELECT max(created_at) FROM activity
                WHERE account_id=:user AND knowledge_id=k.id AND action='download'), false)
                AS download_updated,
            ARRAY(SELECT directory_id FROM knowledge_ref WHERE knowledge_id=k.id) AS refs,
            ARRAY(SELECT name FROM knowledge_tag kt JOIN tag ON tag.id=kt.tag_id WHERE kt.knowledge_id=k.id) AS tags,
            EXISTS(SELECT FROM favorite WHERE account_id=:user AND knowledge_id=k.id) AS starred,
            EXISTS(SELECT FROM activity WHERE account_id=:user AND knowledge_id=k.id
                   AND action IN ('view','download')) AS recorded,
            (SELECT count(*) FROM activity WHERE knowledge_id=k.id AND action='view') AS views,
            (SELECT count(*) FROM activity WHERE knowledge_id=k.id AND action='download') AS downloads
        FROM knowledge k LEFT JOIN asset a ON a.id=k.original_id
        LEFT JOIN material_type m ON m.id=k.type_id JOIN account p ON p.id=k.owner_id
        ORDER BY k.updated_at DESC""",
        user=s.actor,
    )
    for row in records:
        root = row["directory_id"]
        row["edit"] = s.allows(root, "file") and s.active(root)
        row["available"] = row["state"] == "published" and s.active(root)
        row["expires_at"] = (
            row["deleted_at"] + timedelta(days=days)
            if row["state"] == "deleted" and row["deleted_at"]
            else None
        )
        if manage:
            if not row["edit"] or row["state"] == "deleted" and not s.admin:
                continue
        elif include_unavailable:
            if not (row["available"] or row["starred"] or row["recorded"]):
                continue
        elif not row["available"]:
            continue
        row["locations"] = list(
            {i for k in [root, *row["refs"]] if s.active(k) for i in s.path(k)}
        )
        result.append(row)
    return result


@router.get("/library")
def library(
    request: Request,
    manage: bool = False,
    include_unavailable: bool = False,
):
    with workspace(request) as (s, _):
        if manage:
            require(s.mine)
        return {
            "items": catalogue(s, manage, include_unavailable),
            "types": rows(
                s.conn,
                "SELECT id,name,enabled,position FROM material_type ORDER BY position,name",
            ),
            "retention_days": recycle_days(s),
            "history": rows(
                s.conn,
                """SELECT knowledge_id AS id, action,max(created_at) AS time
                FROM activity WHERE account_id=:u AND knowledge_id IS NOT NULL GROUP BY knowledge_id,action
                ORDER BY time DESC""",
                u=s.actor,
            ),
        }


@router.get("/items/{key}")
def detail(key: UUID, request: Request, edit: bool = False):
    with workspace(request) as (s, _):
        k = get(s, key, edit)
        if not edit:
            activity(s, key, "view")
        meta = (
            execute(
                s,
                """SELECT k.id,k.title,k.summary,k.directory_id,k.type_id,k.kind,k.state,k.revision,
                    k.preview_state,k.index_state,k.created_at,k.updated_at,k.published_at,k.deleted_at,
                    a.filename,a.size_bytes,m.name AS type,p.display_name AS owner,
                    ARRAY(SELECT directory_id FROM knowledge_ref WHERE knowledge_id=k.id) AS refs,
                    ARRAY(SELECT name FROM knowledge_tag kt JOIN tag ON tag.id=kt.tag_id
                          WHERE kt.knowledge_id=k.id) AS tags,
                    (SELECT count(*) FROM activity WHERE knowledge_id=k.id AND action='view') AS views,
                    (SELECT count(*) FROM activity WHERE knowledge_id=k.id AND action='download') AS downloads
                FROM knowledge k LEFT JOIN asset a ON a.id=k.original_id
                LEFT JOIN material_type m ON m.id=k.type_id
                JOIN account p ON p.id=k.owner_id WHERE k.id=:k""",
                k=key,
            )
            .mappings()
            .first()
        )
        available = catalogue(s)
        related = [x for x in available if x["id"] != key]
        related.sort(
            key=lambda x: (
                -(x["type_id"] == k.type_id),
                -(x["directory_id"] == k.directory_id),
            )
        )
        preview_error = execute(
            s,
            """SELECT error FROM job WHERE knowledge_id=:k AND revision=:rev
            AND kind='extract' ORDER BY created_at DESC LIMIT 1""",
            k=key,
            rev=k.revision,
        ).scalar()
        result = dict(meta or {})
        result.update(
            {
                "body": k.body,
                "url": k.url,
                "revision": k.revision,
                "preview_state": k.preview_state,
                "index_state": k.index_state,
                "preview_error": preview_error if k.preview_state == "failed" else "",
                "attachments": rows(
                    s.conn,
                    """SELECT a.id,a.filename FROM attachment b JOIN asset a ON b.asset_id=a.id
                    WHERE b.knowledge_id=:k AND b.purpose='attachment'""",
                    k=key,
                ),
                "sheets": rows(
                    s.conn,
                    """SELECT locator,content FROM (
                        SELECT locator,content,ordinal,
                            row_number() OVER (
                                PARTITION BY locator->>'sheet' ORDER BY ordinal
                            ) AS rn
                        FROM chunk WHERE knowledge_id=:k AND revision=:rev
                        AND locator ? 'sheet'
                    ) sheet_rows WHERE rn <= 200 ORDER BY ordinal""",
                    k=key,
                    rev=k.revision,
                ),
                "related": related[:4],
            }
        )
        return result


@router.get("/items/{key}/preview-status")
def preview_status(key: UUID, request: Request):
    with workspace(request) as (s, _):
        k = get(s, key)
        error = execute(
            s,
            """SELECT error FROM job WHERE knowledge_id=:k AND revision=:rev
            AND kind='extract' ORDER BY created_at DESC LIMIT 1""",
            k=key,
            rev=k.revision,
        ).scalar()
        return {
            "revision": k.revision,
            "preview_state": k.preview_state,
            "index_state": k.index_state,
            "preview_error": error if k.preview_state == "failed" else "",
        }


def validate_image(path):
    from PIL import Image, UnidentifiedImageError

    try:
        Image.MAX_IMAGE_PIXELS = 100_000_000
        with Image.open(path) as image:
            width, height = image.size
            require(
                width > 0 and height > 0 and width * height <= 100_000_000,
                "图片尺寸过大",
                422,
            )
            image.verify()
        with Image.open(path) as image:
            image.load()
    except HTTPException:
        raise
    except (
        OSError,
        ValueError,
        SyntaxError,
        UnidentifiedImageError,
        Image.DecompressionBombError,
    ):
        raise HTTPException(422, "图片文件无效或已损坏")


def validate_file(path, name):
    ext = Path(name).suffix.lower()
    with path.open("rb") as f:
        header = f.read(8)
    if ext in IMAGES:
        validate_image(path)
    elif ext == ".pdf":
        require(header.startswith(b"%PDF-"), "PDF 文件格式无效", 422)
    elif ext in OFFICE:
        try:
            with zipfile.ZipFile(path) as z:
                require(
                    OFFICE[ext] in z.namelist()
                    and "[Content_Types].xml" in z.namelist()
                    and sum(i.file_size for i in z.infolist()) <= 2 * 1024**3
                    and not any("vbaproject.bin" in i.lower() for i in z.namelist()),
                    "Office 内容无效、含宏或解压后过大",
                    422,
                )
        except zipfile.BadZipFile:
            raise HTTPException(422, "Office 文件损坏")
    elif ext in (".ppt", ".doc", ".xls"):
        require(
            header == bytes.fromhex("d0cf11e0a1b11ae1"), "旧版 Office 文件格式无效", 422
        )
    elif ext == ".txt":
        try:
            with path.open("rb") as f:
                codecs.getincrementaldecoder("utf8")().decode(f.read(4096))
        except UnicodeDecodeError:
            raise HTTPException(422, "文本应使用 UTF-8")
    else:
        raise HTTPException(
            422, "仅支持 PDF、Word、PowerPoint、Excel、常用图片（PNG/JPEG/WebP/GIF/BMP/TIFF）和 UTF-8 文本"
        )


def store(s, file, created):
    name = re.split(r"[/\\]", file.filename or "")[-1]
    require(
        name and len(name) <= 240 and not re.search(r"[\x00-\x1f]", name),
        "文件名无效",
        422,
    )
    storage = uuid4()
    path = ROOT / str(s.tid) / str(storage)
    path.parent.mkdir(parents=True, exist_ok=True)
    checksum = hashlib.sha256()
    size = 0
    with path.open("xb") as f:
        created.append(path)
        while chunk := file.file.read(1024**2):
            size += len(chunk)
            require(size <= 1024**3, "单文件上限为 1 GB", 413)
            checksum.update(chunk)
            f.write(chunk)
    require(size, "文件为空", 422)
    validate_file(path, name)
    return {
        "name": name,
        "storage": storage,
        "size": size,
        "checksum": checksum.hexdigest(),
        "mime": mimetypes.guess_type(name)[0] or "application/octet-stream",
    }


def asset(s, info):
    return execute(
        s,
        """INSERT INTO asset(tenant_id,storage_key,filename,size_bytes,checksum,mime)
        VALUES (:t,:storage,:name,:size,:checksum,:mime) RETURNING id""",
        **info,
    ).scalar()


class Batch(Input):
    paths: list[str] = Field(min_length=1, max_length=2000)


@router.post("/batches")
def new_batch(body: Batch, request: Request):
    with workspace(request, write=True) as (s, _):
        require(s.mine)
        require(all(0 < len(p) <= 1000 for p in body.paths), "文件路径无效", 422)
        require(
            len(set(body.paths)) == len(body.paths),
            "源文件路径重复，请选择文件夹保留相对路径或分批导入",
            422,
        )
        bid = execute(
            s,
            "INSERT INTO import_batch(tenant_id,actor_id,total) VALUES (:t,:u,:total) RETURNING id",
            total=len(body.paths),
        ).scalar()
        s.conn.execute(
            text("""INSERT INTO import_item(tenant_id,batch_id,row_no,source_path)
            VALUES (:t,:b,:n,:p)"""),
            [
                {"t": s.tid, "b": bid, "n": i, "p": p}
                for i, p in enumerate(body.paths, 1)
            ],
        )
        return {"id": bid}


@router.get("/batches")
def batches(request: Request):
    with workspace(request) as (s, _):
        require(s.mine)
        return rows(
            s.conn,
            """SELECT b.id,b.created_at,b.total,
            (SELECT json_agg(json_build_object('row',row_no,'path',source_path,'result',result,
            'error',error,'id',knowledge_id) ORDER BY row_no) FROM import_item i WHERE i.batch_id=b.id) AS items
            FROM import_batch b WHERE actor_id=:u ORDER BY created_at DESC LIMIT 20""",
            u=s.actor,
        )


class Edit(Input):
    id: UUID | None = None
    revision: int | None = None
    directory_id: UUID
    type_id: UUID | None = None
    kind: Literal["file", "article", "link"] = "file"
    title: str = Field(min_length=1, max_length=240)
    summary: str = Field(default="", max_length=4000)
    body: str = Field(default="", max_length=500000)
    url: HttpUrl | None = None
    tags: list[str] = Field(default_factory=list, max_length=40)
    batch: UUID | None = None
    row: int | None = None
    conflict: Literal["skip", "rename", "replace", "reference"] = "skip"
    nested: bool = False


def folder(s, parent, source):
    from app.access import Scope

    path = source.split("/")[:-1]
    require(
        len(path) <= 30
        and all(p not in ("", ".", "..") and len(p) <= 64 for p in path),
        "相对路径无效",
        422,
    )
    for name in path:
        old = execute(
            s,
            "SELECT id FROM directory WHERE parent_id=:p AND name=:n",
            p=parent,
            n=name,
        ).scalar()
        if not old:
            require(s.allows(parent), "无权创建子目录")
            old = execute(
                s,
                """INSERT INTO directory(tenant_id,parent_id,kind,name)
                VALUES (:t,:p,'folder',:n) RETURNING id""",
                p=parent,
                n=name,
            ).scalar()
            s.nodes = Scope(s.conn, s.tid, s.actor).nodes
        writable(s, old)
        parent = old
    return parent


def add_ref(s, k, target, remove=False):
    writable(s, target)
    require(k.directory_id != target, "不能引用到原目录", 409)
    require(
        remove
        or k.type_id
        or not any(s.nodes[i]["kind"] == "business" for i in s.path(target)),
        "跨业务引用前请补齐类型",
        422,
    )
    if remove:
        execute(
            s,
            "DELETE FROM knowledge_ref WHERE knowledge_id=:id AND directory_id=:d",
            id=k.id,
            d=target,
        )
    else:
        execute(
            s,
            "INSERT INTO knowledge_ref(tenant_id,knowledge_id,directory_id) VALUES (:t,:id,:d)",
            id=k.id,
            d=target,
        )
    s.audit(
        "移除引用" if remove else "新增引用",
        "knowledge",
        k.id,
        None,
        {"title": k.title, "directory": str(target)},
    )


def save(s, b, info, source):
    writable(s, b.directory_id)
    if source and b.nested:
        b.directory_id = folder(s, b.directory_id, source)
    if source and info:
        matches = rows(
            s.conn,
            """SELECT k.id,k.title,k.directory_id,a.checksum FROM knowledge k
            JOIN asset a ON k.original_id=a.id WHERE k.state='published'
            AND (a.checksum=:checksum OR (k.directory_id=:d AND (k.title=:title OR a.filename=:name)))
            ORDER BY k.updated_at DESC""",
            checksum=info["checksum"],
            d=b.directory_id,
            title=b.title,
            name=info["name"],
        )
        same = next((x for x in matches if x["checksum"] == info["checksum"]), None)
        if same:
            if b.conflict == "reference" and same["directory_id"] != b.directory_id:
                add_ref(s, get(s, same["id"]), b.directory_id)
                return "referenced", same["id"]
            return "skipped", same["id"]
        if matches:
            if b.conflict == "replace":
                require(len(matches) == 1, "多份同名资料，请逐项替换", 409)
                previous = get(s, matches[0]["id"], True)
                b.id = previous.id
                b.revision = previous.revision
                b.title = previous.title
                b.summary = previous.summary or ""
                b.type_id = previous.type_id
                b.tags = list(
                    execute(
                        s,
                        "SELECT name FROM tag JOIN knowledge_tag kt ON tag.id=kt.tag_id WHERE kt.knowledge_id=:k",
                        k=b.id,
                    ).scalars()
                )
            elif b.conflict == "rename":
                base = b.title
                i = 2
                while execute(
                    s,
                    "SELECT id FROM knowledge WHERE directory_id=:d AND title=:x",
                    d=b.directory_id,
                    x=b.title,
                ).scalar():
                    b.title = f"{base} ({i})"
                    i += 1
                if b.title == base:
                    b.title = base + " (2)"
            else:
                return "skipped", matches[0]["id"]
    old = get(s, b.id, True) if b.id else None
    if old:
        require(
            old.state != "deleted"
            and old.kind == b.kind
            and old.revision == b.revision,
            "内容已变化，请刷新",
            409,
        )
    if b.type_id:
        require(
            execute(
                s, "SELECT enabled FROM material_type WHERE id=:id", id=b.type_id
            ).scalar()
            or old
            and old.type_id == b.type_id,
            "资料类型未启用",
            422,
        )
    else:
        require(
            s.nodes[s.path(b.directory_id)[-1]]["kind"] == "common"
            and not (
                old
                and execute(
                    s, "SELECT 1 FROM knowledge_ref WHERE knowledge_id=:k", k=old.id
                ).scalar()
            ),
            "请补充资料类型",
            422,
        )
    require(b.kind != "article" or b.body, "请填写正文", 422)
    require(b.kind != "link" or b.url, "请填写有效地址", 422)
    require(b.kind != "file" or info or old, "请选择文件", 422)
    require(b.kind != "link" or not info, "外部链接不接受文件", 422)
    aid = asset(s, info) if info else None
    key = b.id or uuid4()
    rev = old.revision + 1 if old else 1
    original = (aid or (old.original_id if old else None)) if b.kind == "file" else None
    execute(
        s,
        """INSERT INTO knowledge(tenant_id,id,title,summary,directory_id,type_id,owner_id,
        kind,original_id,body,url,state,published_at,revision,preview_state)
        VALUES (:t,:k,:title,:summary,:directory,:type,:u,:kind,:original,:body,:url,'published',now(),:rev,:preview)
        ON CONFLICT(tenant_id,id) DO UPDATE SET title=excluded.title,summary=excluded.summary,
        directory_id=excluded.directory_id,type_id=excluded.type_id,owner_id=excluded.owner_id,
        original_id=excluded.original_id,body=excluded.body,url=excluded.url,revision=excluded.revision,
        updated_at=now(),preview_state=excluded.preview_state,index_state='pending'""",
        k=key,
        title=b.title,
        summary=b.summary,
        directory=b.directory_id,
        type=b.type_id,
        kind=b.kind,
        original=original,
        body=b.body if b.kind == "article" else None,
        url=str(b.url) if b.kind == "link" else None,
        rev=rev,
        preview="pending" if original else "skipped",
    )
    execute(
        s,
        "DELETE FROM knowledge_ref WHERE knowledge_id=:k AND directory_id=:d",
        k=key,
        d=b.directory_id,
    )
    prior = list(
        execute(
            s,
            "SELECT name FROM knowledge_tag kt JOIN tag t ON kt.tag_id=t.id WHERE kt.knowledge_id=:k",
            k=key,
        ).scalars()
    )
    execute(s, "DELETE FROM knowledge_tag WHERE knowledge_id=:k", k=key)
    for name in set(b.tags):
        require(0 < len(name) <= 50, "标签名称无效", 422)
        tag = execute(
            s,
            """INSERT INTO tag(tenant_id,name) VALUES (:t,:n)
            ON CONFLICT(tenant_id,name) DO UPDATE SET name=excluded.name WHERE tag.enabled RETURNING id""",
            n=name,
        ).scalar()
        if not tag and name in prior:
            tag = execute(s, "SELECT id FROM tag WHERE name=:n", n=name).scalar()
        require(tag, "该标签已停用", 422)
        execute(
            s,
            "INSERT INTO knowledge_tag(tenant_id,knowledge_id,tag_id) VALUES (:t,:k,:id)",
            k=key,
            id=tag,
        )
    if b.kind == "article" and aid:
        execute(
            s,
            "INSERT INTO attachment(tenant_id,knowledge_id,asset_id,purpose) VALUES (:t,:k,:id,'attachment')",
            k=key,
            id=aid,
        )
    execute(s, "DELETE FROM chunk WHERE knowledge_id=:k", k=key)
    execute(
        s, "DELETE FROM attachment WHERE knowledge_id=:k AND purpose='preview'", k=key
    )
    execute(
        s,
        "INSERT INTO job(tenant_id,knowledge_id,revision,kind) VALUES (:t,:k,:rev,'extract')",
        k=key,
        rev=rev,
    )
    before = (
        None
        if not old
        else {
            "title": old.title,
            "revision": old.revision,
            "directory": old.directory_id,
            "filename": execute(
                s, "SELECT filename FROM asset WHERE id=:a", a=old.original_id
            ).scalar(),
        }
    )
    label = (
        "移动知识"
        if old and old.directory_id != b.directory_id
        else "替换文件"
        if old and original and info
        else "编辑知识"
        if old
        else "新增知识"
    )
    s.audit(
        label,
        "knowledge",
        key,
        before,
        {
            "title": b.title,
            "revision": rev,
            "directory": b.directory_id,
            "filename": info["name"] if info else None,
        },
    )
    return ("replaced" if old else "created"), key


@router.post("/items")
def submit(request: Request, metadata: str = Form(), file: UploadFile | None = None):
    try:
        b = Edit.model_validate_json(metadata)
    except ValidationError:
        raise HTTPException(422, "请核对名称、链接、目录和资料类型")
    created = []
    try:
        with workspace(request) as (s, _):
            writable(s, b.directory_id)
        info = None
        problem = None
        if file:
            try:
                info = store(s, file, created)
            except HTTPException as e:
                if not b.batch:
                    raise
                problem = e.detail
        with workspace(request, write=True) as (s, _):
            if not b.batch:
                result, key = save(s, b, info, None)
            else:
                require(not b.id and b.kind == "file", "批次仅支持新文件", 422)
                row = (
                    execute(
                        s,
                        """SELECT i.* FROM import_item i JOIN import_batch b ON i.batch_id=b.id
                    WHERE b.actor_id=:u AND b.id=:b AND row_no=:n""",
                        b=b.batch,
                        n=b.row,
                    )
                    .mappings()
                    .first()
                )
                require(row, "批次不存在", 404)
                require(
                    row.result in ("pending", "incomplete", "failed"), "此行已处理", 409
                )
                key = None
                writable(s, b.directory_id)
                if info and info["name"] != row.source_path.split("/")[-1]:
                    problem = "文件名与原导入行不一致"
                if problem:
                    result = "failed"
                elif (
                    not b.type_id
                    and s.nodes[s.path(b.directory_id)[-1]]["kind"] == "industry"
                ):
                    result, problem = "incomplete", "需补充资料类型"
                else:
                    try:
                        with s.conn.begin_nested():
                            result, key = save(s, b, info, row.source_path)
                    except HTTPException as exc:
                        result, problem = "failed", exc.detail
                execute(
                    s,
                    """UPDATE import_item SET result=:r,knowledge_id=:k,error=:e,
                    mapping=CAST(:m AS jsonb) WHERE id=:i""",
                    r=result,
                    k=key,
                    e=problem,
                    i=row.id,
                    m=b.model_dump_json(),
                )
        if result in ("created", "replaced"):
            created.clear()
        return {"id": key, "result": result, "error": problem}
    finally:
        for path in created:
            path.unlink(missing_ok=True)


class Operation(Input):
    action: Literal[
        "publish",
        "offline",
        "delete",
        "restore",
        "purge",
        "star",
        "unstar",
        "reference",
        "unlink",
        "retry",
        "pin",
        "feature",
        "move",
        "classify",
    ]
    target: UUID | None = None
    rank: int = Field(default=0, ge=0, le=100)


@router.post("/items/{key}/action")
def change(key: UUID, body: Operation, request: Request):
    with workspace(request, write=True) as (s, _):
        op = body.action
        if op in ("star", "unstar"):
            row = (
                execute(s, "SELECT id,state,directory_id FROM knowledge WHERE id=:k", k=key)
                .mappings()
                .first()
            )
            require(row, "资料不存在", 404)
            if op == "star":
                require(
                    row["state"] == "published" and s.active(row["directory_id"]),
                    "资料已下架或不存在",
                    404,
                )
                execute(
                    s,
                    "INSERT INTO favorite(tenant_id,account_id,knowledge_id) VALUES (:t,:u,:k) ON CONFLICT DO NOTHING",
                    k=key,
                )
            else:
                execute(
                    s,
                    "DELETE FROM favorite WHERE account_id=:u AND knowledge_id=:k",
                    k=key,
                )
            return {"ok": True}
        k = get(s, key, op not in ("reference", "unlink"))
        if op in ("reference", "unlink"):
            add_ref(s, k, body.target, op == "unlink")
            return {"ok": True}
        require(k.state != "deleted" or op in ("restore", "purge"), "请先恢复", 409)
        if op in ("purge", "restore", "feature", "pin"):
            require(s.admin)
        if op == "purge":
            require(k.state == "deleted", "只能清理回收站", 409)
            execute(s, "DELETE FROM knowledge WHERE id=:k", k=key)
        elif op in ("feature", "pin"):
            require(k.state == "published", "只能推荐已发布资料", 409)
            execute(
                s,
                "UPDATE knowledge SET pinned=NOT pinned WHERE id=:k"
                if op == "pin"
                else "UPDATE knowledge SET featured=NULLIF(:rank,0) WHERE id=:k",
                k=key,
                rank=body.rank,
            )
        elif op == "retry":
            require(
                execute(
                    s,
                    """UPDATE job SET state='pending',attempts=0,error=NULL,run_after=now()
                WHERE knowledge_id=:k AND revision=:rev AND state='failed'""",
                    k=key,
                    rev=k.revision,
                ).rowcount,
                "无失败任务",
                409,
            )
            execute(
                s,
                "UPDATE knowledge SET preview_state='pending',index_state='pending' WHERE id=:k",
                k=key,
            )
        elif op == "move":
            writable(s, body.target)
            require(
                k.type_id or s.nodes[s.path(body.target)[-1]]["kind"] == "common",
                "需先补充资料类型",
                422,
            )
            execute(
                s,
                "UPDATE knowledge SET directory_id=:d WHERE id=:k",
                k=key,
                d=body.target,
            )
            execute(
                s,
                "DELETE FROM knowledge_ref WHERE knowledge_id=:k AND directory_id=:d",
                k=key,
                d=body.target,
            )
        elif op == "classify":
            require(
                execute(
                    s, "SELECT enabled FROM material_type WHERE id=:i", i=body.target
                ).scalar(),
                "类型已停用",
                422,
            )
            execute(
                s, "UPDATE knowledge SET type_id=:d WHERE id=:k", k=key, d=body.target
            )
        else:
            require((op == "restore") == (k.state == "deleted"), "资料状态已改变", 409)
            state = {
                "restore": "offline",
                "publish": "published",
                "offline": "offline",
                "delete": "deleted",
            }[op]
            execute(
                s,
                """UPDATE knowledge SET state=:state,pinned=false,featured=NULL,
                deleted_at=CASE WHEN :state='deleted' THEN now() END WHERE id=:k""",
                state=state,
                k=key,
            )
        label = {
            "publish": "发布",
            "offline": "下架",
            "restore": "恢复",
            "delete": "移入回收站",
            "purge": "永久删除",
            "retry": "重新处理",
            "feature": "精选",
            "pin": "置顶",
            "move": "移动知识",
            "classify": "调整类型",
        }[op]
        s.audit(
            label,
            "knowledge",
            key,
            {"title": k.title, "state": k.state, "directory": k.directory_id},
            {"title": k.title, "action": label, "target": body.target},
        )
        return {"ok": True}


class Taxonomy(Input):
    name: str = Field(min_length=1, max_length=64)
    id: UUID | None = None
    enabled: bool = True
    category: Literal["material_type", "tag"] = "material_type"
    remove: bool = False
    move: Literal["up", "down"] | None = None
    position: int | None = Field(default=None, ge=0, le=10000)


def reorder_type(s, key, move=None, position=None):
    order = list(
        execute(s, "SELECT id FROM material_type ORDER BY position,name,id").scalars()
    )
    require(key in order, "记录不存在", 404)
    if move:
        i = order.index(key)
        j = i + (1 if move == "down" else -1)
        require(0 <= j < len(order), "已到达排序边界", 422)
        order[i], order[j] = order[j], order[i]
    elif position is not None:
        order.remove(key)
        order.insert(max(0, min(position, len(order))), key)
    for i, tid in enumerate(order):
        execute(s, "UPDATE material_type SET position=:p WHERE id=:i", p=i, i=tid)


class Retention(Input):
    days: int = Field(ge=1, le=3650)


@router.get("/recycle")
def recycle_settings(request: Request):
    with workspace(request) as (s, _):
        return {"days": recycle_days(s), "admin": s.admin}


@router.post("/recycle")
def save_recycle_settings(body: Retention, request: Request):
    with workspace(request, write=True) as (s, _):
        require(s.admin)
        previous = recycle_days(s)
        execute(
            s,
            """INSERT INTO configuration(tenant_id,namespace,stage,settings)
            VALUES (:t,'recycle','published',CAST(:d AS jsonb))
            ON CONFLICT(tenant_id,namespace,stage) DO UPDATE
            SET settings=excluded.settings,revision=configuration.revision+1""",
            d=json.dumps({"days": body.days}),
        )
        s.audit(
            "更新回收站保留期",
            "configuration",
            s.tid,
            {"days": previous},
            {"days": body.days},
        )
        return {"days": body.days}


@router.post("/taxonomy")
def taxonomy(body: Taxonomy, request: Request):
    with workspace(request, write=True) as (s, _):
        require(s.admin)
        table = body.category
        if body.remove:
            require(body.id, "请指定要删除的分类", 422)
            if table == "material_type":
                used = execute(
                    s, "SELECT count(*) FROM knowledge WHERE type_id=:i", i=body.id
                ).scalar()
                require(
                    not used,
                    f"该资料类型仍被 {used} 份资料使用，请先迁移或解除关联",
                    409,
                )
            else:
                used = execute(
                    s, "SELECT count(*) FROM knowledge_tag WHERE tag_id=:i", i=body.id
                ).scalar()
                require(
                    not used,
                    f"该标签仍被 {used} 份资料使用，请先解除关联",
                    409,
                )
            require(
                execute(s, f"DELETE FROM {table} WHERE id=:i", i=body.id).rowcount,
                "记录不存在",
                404,
            )
            s.audit("删除分类", table, body.id, {"title": body.name}, None)
            return {"id": body.id}
        if table == "tag" and (body.move or body.position is not None):
            raise HTTPException(422, "标签不支持排序")
        if body.id:
            require(
                execute(
                    s,
                    f"UPDATE {table} SET name=:n,enabled=:e WHERE id=:i",
                    n=body.name,
                    e=body.enabled,
                    i=body.id,
                ).rowcount,
                "记录不存在",
                404,
            )
            key = body.id
        elif table == "material_type":
            pos = execute(
                s, "SELECT COALESCE(MAX(position),-1)+1 FROM material_type"
            ).scalar()
            key = execute(
                s,
                "INSERT INTO material_type(tenant_id,name,enabled,position) VALUES (:t,:n,:e,:p) RETURNING id",
                n=body.name,
                e=body.enabled,
                p=pos,
            ).scalar()
        else:
            key = execute(
                s,
                "INSERT INTO tag(tenant_id,name,enabled) VALUES (:t,:n,:e) RETURNING id",
                n=body.name,
                e=body.enabled,
            ).scalar()
        if table == "material_type" and (body.move or body.position is not None):
            reorder_type(s, key, body.move, body.position)
        action = (
            "调整分类排序"
            if table == "material_type" and (body.move or body.position is not None)
            else "保存分类"
            if body.enabled
            else "停用分类"
        )
        s.audit(
            action,
            table,
            key,
            None,
            {"title": body.name},
        )
        return {"id": key}


class MergeTags(Input):
    source: UUID
    target: UUID


@router.post("/tags/merge")
def merge_tags(body: MergeTags, request: Request):
    with workspace(request, write=True) as (s, _):
        require(s.admin)
        require(body.source != body.target, "请选择不同标签", 422)
        names = dict(execute(
            s, "SELECT id,name FROM tag WHERE id=:src OR (id=:dst AND enabled)",
            src=body.source, dst=body.target,
        ).all())
        require(len(names) == 2, "标签已删除或目标已停用", 409)
        execute(s, """INSERT INTO knowledge_tag(tenant_id, knowledge_id, tag_id)
            SELECT :t,knowledge_id,:dst FROM knowledge_tag WHERE tag_id=:src
            ON CONFLICT (tenant_id,knowledge_id,tag_id) DO NOTHING""",
            src=body.source, dst=body.target)
        count = execute(s, "DELETE FROM knowledge_tag WHERE tag_id=:id", id=body.source).rowcount
        execute(s, "DELETE FROM tag WHERE id=:id", id=body.source)
        s.audit("合并标签", "tag", body.target, {"title": names[body.source]},
                {"title": names[body.target], "count": count})
        return {"count": count}


@router.get("/tags")
def tags(request: Request):
    with workspace(request) as (s, _):
        require(s.admin)
        return rows(s.conn, "SELECT id,name,enabled FROM tag ORDER BY name")


def file_path(s, aid):
    a = (
        execute(s, "SELECT filename,storage_key FROM asset WHERE id=:id", id=aid)
        .mappings()
        .one()
    )
    path = ROOT / str(s.tid) / str(a.storage_key)
    require(path.is_file(), "原件暂不可用", 404)
    return path, a.filename


@router.get("/items/{key}/thumbnail")
def thumbnail(key: UUID, request: Request):
    with workspace(request) as (s, _):
        k = get(s, key)
        asset = execute(s, """SELECT asset_id FROM attachment WHERE knowledge_id=:k
            AND purpose='preview' AND revision=:rev""", k=key, rev=k.revision).scalar()
        require(asset, "暂无缩略图", 404)
        image = file_path(s, asset)[0].with_suffix(".jpg")
        if not image.is_file():
            from fastapi import Response
            return Response(status_code=204)
        return FileResponse(image, media_type="image/jpeg",
                            headers={"Cache-Control": "private, no-store"})


@router.get("/items/{key}/file")
def download(
    key: UUID, request: Request, preview: bool = False, attachment: UUID | None = None
):
    with workspace(request) as (s, _):
        k = get(s, key)
        aid = k.original_id
        if attachment:
            aid = execute(
                s,
                "SELECT asset_id FROM attachment WHERE knowledge_id=:k AND purpose='attachment' AND asset_id=:id",
                k=key,
                id=attachment,
            ).scalar()
        elif preview:
            aid = execute(
                s,
                "SELECT asset_id FROM attachment WHERE knowledge_id=:k AND purpose='preview' AND revision=:r",
                k=key,
                r=k.revision,
            ).scalar()
        require(aid, "预览尚未生成或文件不可用", 404)
        path, name = file_path(s, aid)
        if not preview:
            activity(s, key, "download")
        return FileResponse(
            path,
            filename=name,
            media_type="application/pdf"
            if preview and not attachment
            else "application/octet-stream",
            headers={
                "Cache-Control": "private, no-store",
                "X-Content-Type-Options": "nosniff",
            },
        )


class Selection(Input):
    ids: list[UUID] = Field(min_length=1, max_length=500)


@router.post("/bundle")
def bundle(body: Selection, request: Request):
    with tempfile.NamedTemporaryFile(delete=False, suffix=".zip") as tmp:
        path = Path(tmp.name)
    try:
        names = set()
        skipped = 0
        skipped_items = []
        with (
            workspace(request) as (s, _),
            zipfile.ZipFile(path, "w", allowZip64=True) as z,
        ):
            for key in dict.fromkeys(body.ids):
                try:
                    k = get(s, key)
                    require(k.original_id, "非文件类型，不能打包下载")
                    src, name = file_path(s, k.original_id)
                except HTTPException as exc:
                    skipped += 1
                    title = (
                        execute(s, "SELECT title FROM knowledge WHERE id=:k", k=key).scalar()
                        or str(key)
                    )
                    skipped_items.append(
                        {"id": str(key), "title": title, "reason": str(exc.detail)}
                    )
                    continue
                dest = name
                i = 2
                while dest.casefold() in names:
                    dest = f"{Path(name).stem} ({i}){Path(name).suffix}"
                    i += 1
                names.add(dest.casefold())
                z.write(src, dest)
                activity(s, key, "download")
            require(names, "选中的文件均不可用", 409)
        return FileResponse(
            path,
            filename="knowledge.zip",
            headers={
                "X-Skipped": str(skipped),
                "X-Skipped-Items": quote(
                    json.dumps(skipped_items, ensure_ascii=False)
                ),
            },
            background=BackgroundTask(path.unlink, missing_ok=True),
        )
    except Exception:
        path.unlink(missing_ok=True)
        raise
