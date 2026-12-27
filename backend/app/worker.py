"""Postgres queue with leases. Never publish output from a superseded revision."""

import json
import logging
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from threading import Event, Thread
from uuid import uuid4

from sqlalchemy import text

from app.db import database, set_tenant
from app.models import embeddings, setting

engine = database()
stop = Event()
log = logging.getLogger(__name__)
IMAGES = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".tif", ".tiff"}
TEXT_PREVIEW_LINES = 800
TEXT_PREVIEW_CHARS = 120_000


def beat():
    while not stop.is_set():
        try:
            with engine.begin() as conn:
                conn.execute(
                    text("""INSERT INTO heartbeat(service,seen_at) VALUES ('worker',now())
                    ON CONFLICT(service) DO UPDATE SET seen_at=excluded.seen_at""")
                )
        except Exception:
            log.exception("heartbeat")
        stop.wait(10)


def collect_assets():
    # Keep a grace period for in-flight downloads; only delete unreferenced assets.
    paths = []
    with engine.begin() as conn:
        for tid in list(conn.scalars(text("SELECT id FROM tenant WHERE enabled"))):
            set_tenant(conn, tid)
            keys = conn.scalars(
                text("""
                DELETE FROM asset a WHERE a.created_at<now()-interval '24 hours'
                AND NOT EXISTS (SELECT FROM knowledge k WHERE k.original_id=a.id)
                AND NOT EXISTS (SELECT FROM attachment b WHERE b.asset_id=a.id)
                RETURNING storage_key""")
            )
            paths.extend(Path("/data") / str(tid) / str(key) for key in keys)
    for path in paths:
        path.unlink(missing_ok=True)
        path.with_suffix(".jpg").unlink(missing_ok=True)


def purge_expired():
    count = 0
    with engine.begin() as conn:
        for tid in list(conn.scalars(text("SELECT id FROM tenant WHERE enabled"))):
            set_tenant(conn, tid)
            saved = conn.scalar(
                text(
                    "SELECT settings FROM configuration WHERE namespace='recycle' AND stage='published'"
                )
            ) or {}
            try:
                days = max(1, min(3650, int(saved.get("days", 30))))
            except (TypeError, ValueError, AttributeError):
                days = 30
            count += conn.execute(
                text("""
                DELETE FROM knowledge WHERE state='deleted' AND deleted_at IS NOT NULL
                AND deleted_at <= now() - make_interval(days => :days)
                """),
                {"days": days},
            ).rowcount
    return count


def embed_pending():
    if not setting("MODEL_BASE_URL") or not setting("EMBED_MODEL"):
        return False
    with engine.begin() as conn:
        for tid in list(conn.scalars(text("SELECT id FROM tenant WHERE enabled"))):
            set_tenant(conn, tid)
            work = conn.execute(
                text("""
                SELECT c.id,c.content FROM chunk c JOIN knowledge k
                ON c.knowledge_id=k.id AND c.revision=k.revision
                WHERE k.state='published' AND c.model IS DISTINCT FROM :model
                ORDER BY c.created_at LIMIT 32
            """),
                {"model": setting("EMBED_MODEL")},
            ).all()
            if work:
                break
        else:
            return False
    vectors = embeddings([r.content for r in work])
    if not vectors:
        return False
    with engine.begin() as conn:
        set_tenant(conn, tid)
        conn.execute(
            text("UPDATE chunk SET embedding=CAST(:v AS vector),model=:m WHERE id=:id"),
            [
                {"id": row.id, "v": json.dumps(v), "m": setting("EMBED_MODEL")}
                for row, v in zip(work, vectors)
            ],
        )
    return True


def claim():
    with engine.begin() as c:
        for tid in list(c.scalars(text("SELECT id FROM tenant WHERE enabled"))):
            set_tenant(c, tid)
            row = (
                c.execute(
                    text("""WITH todo AS (
                SELECT id FROM job WHERE kind='extract' AND
                 ((state='pending' AND run_after<=now()) OR (state='running' AND lease_until<now()))
                ORDER BY run_after LIMIT 1 FOR UPDATE SKIP LOCKED)
                UPDATE job SET state='running',attempts=attempts+1,lease_token=gen_random_uuid(),
                  lease_until=now()+interval '10 minutes'
                FROM todo WHERE job.id=todo.id RETURNING job.*""")
                )
                .mappings()
                .first()
            )
            if not row:
                continue
            doc = (
                c.execute(
                    text("""SELECT k.title,k.summary,k.body,k.kind,a.filename,a.storage_key FROM knowledge k
                LEFT JOIN asset a ON a.id=k.original_id WHERE k.id=:k AND k.revision=:rev"""),
                    {"k": row.knowledge_id, "rev": row.revision},
                )
                .mappings()
                .first()
            )
            if not doc:
                c.execute(
                    text(
                        "UPDATE job SET state='cancelled',lease_token=NULL,lease_until=NULL WHERE id=:i"
                    ),
                    {"i": row.id},
                )
                continue
            return row, doc


def image_preview(src, tmp):
    from PIL import Image, ImageOps

    frames = []
    with Image.open(src) as image:
        count = min(getattr(image, "n_frames", 1), 50)
        for index in range(count):
            if index:
                image.seek(index)
            frame = ImageOps.exif_transpose(image.copy())
            if frame.mode in ("RGBA", "LA") or "transparency" in frame.info:
                rgba = frame.convert("RGBA")
                background = Image.new("RGB", rgba.size, (255, 255, 255))
                background.paste(rgba, mask=rgba.split()[-1])
                frame = background
            else:
                frame = frame.convert("RGB")
            frame.thumbnail((1800, 1800))
            frames.append(frame)
    if not frames:
        raise ValueError("empty image")
    pdf = tmp / "source.pdf"
    if len(frames) == 1:
        frames[0].save(pdf, "PDF", resolution=150.0)
    else:
        frames[0].save(
            pdf,
            "PDF",
            save_all=True,
            append_images=frames[1:],
            resolution=150.0,
        )
    thumb = frames[0].copy()
    thumb.thumbnail((640, 640))
    thumb.save(tmp / "cover.jpg", "JPEG", quality=88)
    return pdf


def convert(doc, tid, tmp):
    parts = []

    def split(value, locator):
        value = value.replace(chr(0), "").strip()
        for start in range(0, len(value), 1000):
            if len(parts) >= 1500:
                break
            parts.append((value[start : start + 1000], locator))

    split(
        "\n".join(filter(None, [doc.title, doc.summary, doc.body])),
        {"source": "metadata"},
    )
    if not doc.storage_key:
        return parts, None
    ext = Path(doc.filename).suffix.lower()
    src = tmp / ("source" + ext)
    shutil.copyfile(Path("/data") / str(tid) / str(doc.storage_key), src)
    os.chown(tmp, 65534, 65534)

    def run(*cmd):
        process = subprocess.Popen(
            cmd,
            cwd=tmp,
            user=65534,
            group=65534,
            extra_groups=[],
            env={"HOME": str(tmp), "PATH": "/usr/bin:/bin", "LANG": "C.UTF-8"},
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        try:
            code = process.wait(timeout=100)
        except subprocess.TimeoutExpired:
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            process.kill()
            process.wait()
            raise
        if code:
            raise subprocess.CalledProcessError(code, cmd)

    pdf = tmp / "source.pdf"
    if ext in IMAGES:
        try:
            pdf = image_preview(src, tmp)
        except Exception as exc:
            raise ValueError("image preview") from exc
        return parts, pdf
    if ext == ".txt":
        full_text = src.read_text(encoding="utf-8")
        line = 1
        for start in range(0, len(full_text), 1000):
            if len(parts) >= 1500:
                break
            chunk = full_text[start : start + 1000].replace(chr(0), "").strip()
            if chunk:
                parts.append((chunk, {"line": line}))
            line += full_text[start : start + 1000].count("\n")
        lines = full_text.splitlines()
        preview = "\n".join(lines[:TEXT_PREVIEW_LINES])
        if len(preview) > TEXT_PREVIEW_CHARS:
            preview = preview[:TEXT_PREVIEW_CHARS]
        if len(full_text) > len(preview):
            preview += "\n\n—— 预览内容已截断，完整内容请下载原件 ——"
        src.write_text(preview, encoding="utf-8")
    if ext != ".pdf":
        profile = tmp / "profile"
        run(
            "libreoffice",
            "--headless",
            "--norestore",
            "--nodefault",
            "-env:UserInstallation=" + profile.as_uri(),
            "--convert-to",
            "pdf",
            "--outdir",
            str(tmp),
            str(src),
        )
    if pdf.is_symlink() or not pdf.is_file() or not pdf.stat().st_size:
        raise ValueError("no PDF")
    run("pdftotext", "-layout", str(pdf), "pages.txt")
    pages = tmp / "pages.txt"
    if pages.is_symlink():
        raise ValueError("unexpected path")
    if ext == ".xlsx":
        import openpyxl

        wb = openpyxl.load_workbook(src, read_only=True, data_only=True)
        try:
            sheets = list(wb.worksheets)
            per_sheet = max(50, min(500, 1200 // max(1, len(sheets))))
            for ws in sheets:
                for i, row in enumerate(
                    ws.iter_rows(
                        values_only=True, max_col=min(ws.max_column or 100, 100)
                    ),
                    1,
                ):
                    if i > per_sheet or len(parts) >= 1500:
                        break
                    line = "\t".join(
                        str(v) if v is not None else "" for v in row
                    )
                    if line.strip():
                        split(line, {"sheet": ws.title, "row": i})
        finally:
            wb.close()
    if ext != ".txt":
        with pages.open("rb") as f:
            for i, page in enumerate(
                f.read(8000000).decode("utf8", "replace").split("\f"), 1
            ):
                split(page, {"page": i})
    try:
        run(
            "pdftoppm",
            "-singlefile",
            "-scale-to",
            "640",
            "-jpeg",
            str(pdf),
            "cover",
        )
    except subprocess.SubprocessError:
        (tmp / "cover.jpg").unlink(missing_ok=True)
    return parts, pdf


def finish(job, parts, pdf, vectors, error=None):
    tid = job.tenant_id
    with engine.begin() as c:
        set_tenant(c, tid)
        args = {
            "t": tid,
            "k": job.knowledge_id,
            "rev": job.revision,
            "j": job.id,
            "token": job.lease_token,
        }

        def sql(stmt, **params):
            return c.execute(text(stmt), {**args, **params})

        current = sql("SELECT revision FROM knowledge WHERE id=:k FOR UPDATE").scalar()
        if not sql(
            "SELECT id FROM job WHERE id=:j AND lease_token=:token FOR UPDATE"
        ).scalar():
            return
        state = "done"
        if current != job.revision:
            state = "cancelled"
        elif error:
            state = "failed" if job.attempts >= job.max_attempts else "pending"
            if state == "failed":
                sql(
                    "UPDATE knowledge SET preview_state='failed',index_state='failed' WHERE id=:k"
                )
        else:
            if pdf:
                storage = uuid4()
                dest = Path("/data") / str(tid) / str(storage)
                shutil.copyfile(pdf, dest)
                cover = pdf.parent / "cover.jpg"
                if not cover.is_symlink() and cover.is_file() and 0 < cover.stat().st_size < 2000000:
                    shutil.copyfile(cover, dest.with_suffix(".jpg"))
                import hashlib

                with dest.open("rb") as f:
                    checksum = hashlib.file_digest(f, "sha256").hexdigest()
                asset = sql(
                    """INSERT INTO asset(tenant_id,storage_key,filename,size_bytes,mime,checksum)
                    VALUES (:t,:storage,'preview.pdf',:size,'application/pdf',:checksum) RETURNING id""",
                    storage=storage,
                    size=dest.stat().st_size,
                    checksum=checksum,
                ).scalar()
                sql(
                    """INSERT INTO attachment(tenant_id,knowledge_id,asset_id,purpose,revision)
                    VALUES (:t,:k,:a,'preview',:rev)""",
                    a=asset,
                )
            sql("DELETE FROM chunk WHERE knowledge_id=:k")
            if parts:
                c.execute(
                    text("""INSERT INTO chunk(tenant_id,knowledge_id,revision,ordinal,content,locator,embedding,model)
                    VALUES (:t,:k,:rev,:i,:body,CAST(:loc AS jsonb),CAST(:vec AS vector),:model)"""),
                    [
                        dict(
                            args,
                            i=i,
                            body=body,
                            loc=json.dumps(loc),
                            vec=json.dumps(vectors[i]) if vectors else None,
                            model=setting("EMBED_MODEL") if vectors else None,
                        )
                        for i, (body, loc) in enumerate(parts)
                    ],
                )
            sql(
                "UPDATE knowledge SET preview_state=:preview,index_state='ready' WHERE id=:k",
                preview="ready" if pdf else "skipped",
            )
        sql(
            """UPDATE job SET state=:state,error=:err,lease_token=NULL,lease_until=NULL,
            run_after=now()+interval '5 seconds' WHERE id=:j""",
            state=state,
            err=error,
        )


def failure_reason(exc):
    if isinstance(exc, subprocess.TimeoutExpired):
        return "转换超时"
    if isinstance(exc, subprocess.CalledProcessError):
        return "文件损坏或格式无法解析"
    if isinstance(exc, ValueError):
        return "无法生成预览"
    return "预览转换失败"


def process():
    task = claim()
    if not task:
        return False
    job, doc = task
    try:
        with tempfile.TemporaryDirectory() as folder:
            parts, pdf = convert(doc, job.tenant_id, Path(folder))
            vectors = []
            if setting("EMBED_MODEL") and setting("MODEL_BASE_URL"):
                try:
                    for i in range(0, len(parts), 64):
                        batch = embeddings([v for v, _ in parts[i : i + 64]])
                        if not batch:
                            raise ValueError()
                        vectors.extend(batch)
                except (
                    OSError,
                    ValueError,
                    TypeError,
                    KeyError,
                    IndexError,
                    AttributeError,
                    ArithmeticError,
                ):
                    vectors = []
                    log.warning("Embedding unavailable, keeping text index")
            finish(job, parts, pdf, vectors)
    except Exception as exc:  # noqa: BLE001 - malformed documents must not stop the queue
        log.warning("Extraction %s failed: %s", job.id, type(exc).__name__)
        finish(job, [], None, [], failure_reason(exc))
    return True


if __name__ == "__main__":
    if "--check" in sys.argv:
        with engine.connect() as conn:
            sys.exit(
                0
                if conn.scalar(
                    text(
                        "SELECT seen_at>now()-interval '30 seconds' FROM heartbeat WHERE service='worker'"
                    )
                )
                else 1
            )
    signal.signal(signal.SIGTERM, lambda *_: stop.set())
    Thread(target=beat, daemon=True).start()
    sweep = retry = 0
    while not stop.is_set():
        try:
            if time.monotonic() > sweep:
                sweep = time.monotonic() + 3600
                collect_assets()
                purge_expired()
            if process():
                continue
            if time.monotonic() > retry:
                retry = time.monotonic() + 60
                if embed_pending():
                    retry = 0
            stop.wait(1)
        except Exception:
            log.exception("queue")
            stop.wait(5)
