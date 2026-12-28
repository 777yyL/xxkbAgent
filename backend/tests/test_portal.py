"""Integration with HTTP, PostgreSQL, a real office converter and local protocol fixtures."""

import io
import json
import os
import threading
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.parse import unquote
from urllib.request import Request, urlopen

from app import worker
from app.db import set_tenant
from http_case import HttpCase
from openpyxl import Workbook
from sqlalchemy import text


class MockModel(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        data = json.loads(self.rfile.read(int(self.headers["content-length"])))
        if self.path == "/v1/chat/completions":
            reply = {"choices": [{"message": {"content": "本地协议测试回复"}}]}
        elif self.path == "/v1/embeddings":
            reply = {
                "data": [
                    {"index": i, "embedding": [1.0, 0.0]}
                    for i, _ in enumerate(data["input"])
                ]
            }
        elif self.path == "/rerank":
            reply = {"results": [{"index": 0}]}
        else:
            self.send_error(404)
            return
        self.send_response(200)
        self.end_headers()
        self.wfile.write(json.dumps(reply).encode())


class PortalTest(HttpCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), MockModel)
        endpoint = "http://127.0.0.1:" + str(server.server_port)
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        env = patch.dict(
            os.environ,
            MODEL_BASE_URL=endpoint + "/v1",
            CHAT_MODEL="test",
            EMBED_MODEL="demo",
            RERANK_URL=endpoint + "/rerank",
        )
        env.start()
        cls.addClassCleanup(env.stop)
        cls.addClassCleanup(worker.engine.dispose)
        super().setUpClass()

    def setUp(self):
        super().setUp()
        self.base = {
            "title": "业务资料",
            "directory_id": self.ids["执法办案"],
            "type_id": self.call("library")["types"][0]["id"],
        }

    def binary(self, path, raw=None, status=200, user="liming", method=None):
        headers = {"Authorization": "Bearer " + self.tokens[user]}
        if raw:
            headers["Content-Type"] = "multipart/form-data; boundary=HNTEST"
        try:
            response = urlopen(
                Request(
                    "http://127.0.0.1:8901/api/" + path,
                    data=raw,
                    headers=headers,
                    method=method,
                ),
                timeout=15,
            )
        except HTTPError as e:
            response = e
        with response:
            data = response.read()
            self.assertEqual(response.status, status, data[:160])
            return data

    def send(self, name=None, data=b"", user="liming", status=200, **fields):
        form = (
            b'--HNTEST\r\nContent-Disposition: form-data; name="metadata"\r\n\r\n'
            + json.dumps({**self.base, **fields}).encode()
        )
        if name:
            form += (
                f'\r\n--HNTEST\r\nContent-Disposition: form-data; name="file"; filename="{name}"\r\nContent-Type: application/octet-stream\r\n\r\n'.encode()
                + data
            )
        return json.loads(
            self.binary("items", form + b"\r\n--HNTEST--\r\n", status, user)
        )

    def test_merge_tags(self):
        names = ["临时源标签", "临时目标标签"]
        key = self.send(kind="article", title="标签验证", body="正文", tags=names)["id"]
        tags = {t["name"]: t["id"] for t in self.call("tags")}
        body = {"source": tags[names[0]], "target": tags[names[1]]}
        self.call("tags/merge", body, user="wangxue", status=403)
        self.assertEqual(self.call("tags/merge", body)["count"], 1)
        self.assertEqual(next(i for i in self.call("library")["items"] if i["id"] == key)["tags"], names[1:])

    def test_industry_cover(self):
        state = self.call("workspace")
        cover = {"icon": 2, "description": "行业介绍"}
        data = {"version": state["version"], "id": self.ids["公安"], **cover}
        self.call("industry-cover", data, user="wangxue", status=403)
        self.call("industry-cover", {**data, "id": self.ids["普教"]}, status=422)
        self.call("industry-cover", {**data, "image": "bad"}, status=422)
        self.call("industry-cover", data)
        nodes = self.call("workspace", user="zhaochen")["nodes"]
        self.assertEqual(next(n for n in nodes if n["id"] == data["id"])["cover"], cover)
        self.call("industry-cover", data, status=409)

    def test_access(self):
        self.send("x.txt", b"x", user="zhaochen", status=403)
        self.send(
            "x.txt", b"x", user="wangxue", directory_id=self.ids["普教"], status=403
        )
        self.send("bad.docx", b"not an office file", status=422)
        self.send(kind="link", url="javascript:void(0)", status=422)
        key = self.send(
            kind="article", body="核对正文", title="阅读测试", user="wangxue"
        )["id"]
        self.assertEqual(self.call("items/" + key)["body"], "核对正文")
        self.call(
            "items/" + key + "/action",
            {"action": "reference", "target": self.ids["普教"]},
        )
        self.assertEqual(
            next(i for i in self.call("library")["items"] if i["id"] == key)["refs"],
            [self.ids["普教"]],
        )
        self.call("items/" + key + "/action", {"action": "delete"}, user="wangxue")
        self.call("items/" + key, status=404)
        self.call(
            "items/" + key + "/action",
            {"action": "restore"},
            user="wangxue",
            status=403,
        )
        self.call("items/" + key + "/action", {"action": "restore"})
        self.call("items/" + key, status=404)
        self.call("items/" + key + "/action", {"action": "publish"})
        self.assertEqual(self.call("items/" + key)["body"], "核对正文")

    def test_batch(self):
        b = self.call("batches", {"paths": [f"{i}.txt" for i in range(1, 9)]})["id"]

        def send(i, data, **extra):
            return self.send(
                f"{i}.txt", data, title=f"资料{i}", batch=b, row=i, **extra
            )

        for i in range(1, 5):
            send(i, str(i).encode())
        send(5, b"1")
        send(6, b"2")
        send(7, b"7", type_id=None)
        send(8, b"")

        def counts():
            result = [i["result"] for i in self.call("batches")[0]["items"]]
            self.assertEqual(len(result), 8)
            return [
                result.count(k) for k in ("created", "skipped", "incomplete", "failed")
            ]

        self.assertEqual(counts(), [4, 2, 1, 1])
        send(8, b"8")
        self.assertEqual(counts(), [5, 2, 1, 0])
        send(7, b"7")
        self.assertEqual(counts(), [6, 2, 0, 0])
        send(7, b"7", status=409)

    def test_file_lifecycle(self):
        key = self.send("demo.txt", b"MODEL999", title="版本测试")["id"]
        path = "items/" + key
        self.call(path + "/action", {"action": "star"})
        self.assertFalse(
            any(i["starred"] for i in self.call("library", user="zhaochen")["items"])
        )
        self.send("bad.pdf", b"bad", id=key, revision=1, status=422)
        self.assertEqual(self.binary(path + "/file"), b"MODEL999")
        self.send("v2.txt", b"NEW123", id=key, revision=1)
        self.send("stale.txt", b"stale", id=key, revision=1, status=409)
        self.assertEqual(self.binary(path + "/file"), b"NEW123")
        self.assertTrue(
            next(i for i in self.call("library")["items"] if i["id"] == key)["starred"]
        )
        self.assertFalse(self.call("search", {"q": "MODEL999"})["items"])
        self.call(path + "/action", {"action": "offline"})
        self.binary(path + "/file", status=404)
        self.call(path + "/action", {"action": "delete"})
        self.call(path + "/action", {"action": "purge"})

    def test_preview_and_retrieval(self):
        wb = Workbook()
        wb.active.append(["型号", "数量"])
        wb.active.append(["XYZ345", 4])
        wb.create_sheet("软件").append(["应用", 10])
        buf = io.BytesIO()
        wb.save(buf)
        key = self.send(
            "test.xlsx", buf.getvalue(), title="校园清单", directory_id=self.ids["普教"]
        )["id"]
        for _ in range(30):
            worker.process()
            if self.call("items/" + key)["sheets"]:
                break
        self.assertEqual(len(self.call("items/" + key)["sheets"]), 3)
        self.assertTrue(self.binary("items/" + key + "/thumbnail").startswith(bytes([255, 216])))
        self.assertTrue(
            self.binary("items/" + key + "/file?preview=true").startswith(b"%PDF")
        )
        with worker.engine.begin() as conn:
            set_tenant(
                conn, conn.scalar(text("SELECT id FROM tenant WHERE code='henan'"))
            )
            self.assertEqual(
                conn.scalar(
                    text(
                        "SELECT max(vector_dims(embedding)) FROM chunk WHERE knowledge_id=:k"
                    ),
                    {"k": key},
                ),
                2,
            )
        hit = self.call("search", {"q": "XYZ345"})
        self.assertEqual(hit["items"][0]["id"], key)
        self.assertEqual(hit["items"][0]["locator"]["row"], 2)
        self.assertFalse(
            self.call("search", {"q": "执法办案支持华为麒麟990吗"})["items"]
        )
        answer = self.call("search", {"q": "明天拜访中学，找智慧校园方案", "ask": True})
        self.assertIn("已按普教查找", answer["answer"])
        self.assertIn("本地协议测试回复", answer["answer"])
        follow = self.call("search", {
            "q": "执法办案支持华为麒麟990吗", "ask": True, "context": answer["context"]
        })
        self.assertEqual(follow["items"], [])
        self.assertNotIn("普教", follow["context"])
        self.assertIn("无法核实", follow["answer"])
        self.assertEqual(answer["items"][0]["id"], key)
        self.call("items/" + key + "/action", {"action": "offline"})
        self.assertFalse(self.call("search", {"q": "XYZ345"})["items"])

    def test_bundle(self):
        keys = [self.send("same.txt", v)["id"] for v in (b"first", b"second")]
        token = self.tokens["liming"]
        req = Request(
            "http://127.0.0.1:8901/api/bundle",
            data=json.dumps({"ids": keys * 2}).encode(),
            headers={
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token,
            },
        )
        with urlopen(req) as r, zipfile.ZipFile(io.BytesIO(r.read())) as z:
            self.assertEqual(z.namelist(), ["same.txt", "same (2).txt"])
        self.assertEqual(
            sum(r["total"] for r in self.call("metrics") if r["action"] == "download"),
            2,
        )

    def test_guides(self):
        initial = self.call("agent")["values"]
        self.call("agent/save", initial, user="zhaochen", status=403)
        self.call(
            "agent/save",
            dict(initial, address="https://invalid.local/?a=1"),
            status=422,
        )
        changed = dict(initial, identifier="hn_demo")
        self.call("agent/save", changed)
        self.assertEqual(self.call("agent")["values"], initial)
        self.call("agent/publish", changed)
        self.assertEqual(self.call("agent")["values"], changed)
        self.assertIn(
            "SKILL.md", zipfile.ZipFile(io.BytesIO(self.binary("skill"))).namelist()
        )
        self.call("mcp", {"method": "tools/list"}, status=401)
        self.call("agent/test", changed, status=403)
        self.call("agent/sync-mcp", changed, status=503)

    def test_explicit_import_replace(self):
        old = self.send("original.txt", b"before", title="same")["id"]
        batch = self.call("batches", {"paths": ["original.txt"]})["id"]
        change = self.send(
            "original.txt",
            b"after",
            title="same",
            batch=batch,
            row=1,
            conflict="replace",
        )
        self.assertEqual((change["result"], change["id"]), ("replaced", old))
        self.assertEqual(self.call("items/" + old)["revision"], 2)

    def test_taxonomy(self):
        t = self.call("taxonomy", {"name": "培训手册"})["id"]
        self.call("taxonomy", {"id": t, "name": "培训手册", "enabled": False})
        self.send("types.txt", b"types", type_id=t, status=422)
        self.call("taxonomy", {"id": t, "name": "培训手册", "remove": True})
        self.call("analytics", user="zhaochen", status=403)

    def test_multi_channel(self):
        from app.access import oa_session
        from app.agent import mcp
        from fastapi import Request as ASGIRequest

        def req(**headers):
            return ASGIRequest(
                {
                    "type": "http",
                    "headers": [(k.encode(), v.encode()) for k, v in headers.items()],
                }
            )

        with patch("app.agent.secret", return_value="fixture"):
            request = req(authorization="Bearer fixture")
            tools = mcp(request, {"id": 1, "method": "tools/list"})["result"]["tools"]
            self.assertEqual([x["name"] for x in tools], ["search_knowledge"])
            self.assertIn(
                "error",
                mcp(
                    request,
                    {"id": 2, "method": "tools/call", "params": {"name": "write"}},
                ),
            )
            self.send(kind="article", body="read only", title="协议验证")
            result = mcp(
                request,
                {
                    "id": 3,
                    "method": "tools/call",
                    "params": {
                        "name": "search_knowledge",
                        "arguments": {"q": "协议验证"},
                    },
                },
            )
            self.assertIn("协议验证", result["result"]["content"][0]["text"])
        with (
            patch.dict(os.environ, LOCAL_IDENTITIES="0"),
            patch("app.access.secret", return_value="fixture"),
        ):
            login = oa_session(req(**{"x-oa-id": "liming", "x-gateway-key": "fixture"}))
            self.assertTrue(login["token"].startswith("oa."))

    def test_skill_validation(self):
        def put(content, status):
            self.binary(
                "skill",
                b'--HNTEST\r\nContent-Disposition: form-data; name="file"; filename="demo.zip"\r\nContent-Type: application/zip\r\n\r\n'
                + content
                + b"\r\n--HNTEST--\r\n",
                status,
                method="PUT",
            )

        original = self.binary("skill")
        put(b"invalid", 422)
        self.assertEqual(self.binary("skill"), original)
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as archive:
            archive.writestr("SKILL.md", "Test skill")
        put(buf.getvalue(), 200)
        self.assertEqual(self.binary("skill?draft=true"), buf.getvalue())
        draft = self.call("agent?draft=true")["values"]
        self.call("agent/publish", draft)
        self.assertEqual(self.binary("skill"), buf.getvalue())
        self.assertEqual(self.call("agent")["package_name"], "demo.zip")
        self.assertTrue(self.call("agent?draft=true")["custom"])
        self.call("skill?draft=true", user="zhaochen", status=403)
    def test_personal_unavailable_and_unstar(self):
        key = self.send("persist.txt", b"personal record", title="个人记录失效")["id"]
        self.call(f"items/{key}/action", {"action": "star"})
        self.call(f"items/{key}/action", {"action": "offline"})
        normal = self.call("library")["items"]
        self.assertFalse(any(i["id"] == key for i in normal))
        personal = self.call("library?include_unavailable=true")["items"]
        item = next(i for i in personal if i["id"] == key)
        self.assertFalse(item["available"])
        self.assertTrue(item["starred"])
        self.call(f"items/{key}/action", {"action": "unstar"})
        personal2 = self.call("library?include_unavailable=true")["items"]
        self.assertFalse(any(i["id"] == key for i in personal2))
        self.call(f"items/{key}/action", {"action": "star"}, status=404)
        self.call(f"items/{key}/action", {"action": "delete"})
        self.call(f"items/{key}/action", {"action": "purge"})

    def test_type_ordering_and_delete_message(self):
        t1 = self.call("taxonomy", {"name": "排序验证甲", "enabled": False})["id"]
        types = {x["id"]: x for x in self.call("library")["types"]}
        self.assertFalse(types[t1]["enabled"])
        t2 = self.call("taxonomy", {"name": "排序验证乙"})["id"]
        ids = [x["id"] for x in self.call("library")["types"]]
        self.assertLess(ids.index(t1), ids.index(t2))
        self.call("taxonomy", {"id": t1, "name": "排序验证甲", "enabled": False, "move": "down"})
        ids = [x["id"] for x in self.call("library")["types"]]
        self.assertGreater(ids.index(t1), ids.index(t2))
        self.call("taxonomy", {"id": t1, "name": "排序验证甲", "enabled": False, "move": "up"})
        ids = [x["id"] for x in self.call("library")["types"]]
        self.assertLess(ids.index(t1), ids.index(t2))
        t3 = self.call("taxonomy", {"name": "排序验证丙", "position": 0})["id"]
        self.assertEqual(self.call("library")["types"][0]["id"], t3)
        used = self.call(
            "taxonomy",
            {"id": self.base["type_id"], "name": "解决方案", "remove": True},
            status=409,
        )
        self.assertIn("使用", used["detail"])
        for tid, name in ((t1, "排序验证甲"), (t2, "排序验证乙"), (t3, "排序验证丙")):
            self.call("taxonomy", {"id": tid, "name": name, "remove": True})

    def test_recycle_settings_and_purge(self):
        self.assertEqual(self.call("recycle")["days"], 30)
        self.call("recycle", {"days": 7}, user="wangxue", status=403)
        self.call("recycle", {"days": 7})
        self.assertEqual(self.call("recycle")["days"], 7)
        key = self.send("recycle.txt", b"keep", title="回收站期限样本")["id"]
        self.call(f"items/{key}/action", {"action": "delete"})
        manage = self.call("library?manage=true")
        self.assertEqual(manage["retention_days"], 7)
        item = next(i for i in manage["items"] if i["id"] == key)
        self.assertTrue(item["expires_at"])
        self.assertTrue(any(a["action"] == "更新回收站保留期" for a in self.call("audit")))
        with worker.engine.begin() as conn:
            set_tenant(conn, conn.scalar(text("SELECT id FROM tenant WHERE code='henan'")))
            conn.execute(
                text("UPDATE knowledge SET deleted_at=now()-interval '8 days' WHERE id=:k"),
                {"k": key},
            )
        self.assertGreaterEqual(worker.purge_expired(), 1)
        self.assertFalse(any(i["id"] == key for i in self.call("library?manage=true")["items"]))
        self.call("recycle", {"days": 30})

    def test_detail_metadata_and_related(self):
        key = self.send("detail.txt", b"detail", title="详情元数据样本", tags=["标签一"])["id"]
        other = self.send("related.txt", b"related", title="相关推荐样本")["id"]
        detail = self.call("items/" + key)
        for field in ("title", "summary", "type", "tags", "owner", "updated_at", "views", "downloads", "related"):
            self.assertIn(field, detail)
        self.assertEqual(detail["title"], "详情元数据样本")
        self.assertIn("标签一", detail["tags"])
        self.assertGreaterEqual(detail["views"], 1)
        self.assertTrue(any(r["id"] == other for r in detail["related"]))
        self.call(f"items/{other}/action", {"action": "offline"})
        detail2 = self.call("items/" + key)
        self.assertFalse(any(r["id"] == other for r in detail2["related"]))
        for item_id in (key, other):
            self.call(f"items/{item_id}/action", {"action": "delete"})
            self.call(f"items/{item_id}/action", {"action": "purge"})

    def test_bundle_skipped_details(self):
        valid = self.send("valid.txt", b"valid", title="打包可用")["id"]
        invalid = self.send("offline.txt", b"invalid", title="打包不可用")["id"]
        self.call(f"items/{invalid}/action", {"action": "offline"})
        req = Request(
            "http://127.0.0.1:8901/api/bundle",
            data=json.dumps({"ids": [valid, invalid, valid]}).encode(),
            headers={
                "Content-Type": "application/json",
                "Authorization": "Bearer " + self.tokens["liming"],
            },
        )
        with urlopen(req) as response:
            names = zipfile.ZipFile(io.BytesIO(response.read())).namelist()
            self.assertEqual(response.headers.get("X-Skipped"), "1")
            skipped = json.loads(unquote(response.headers.get("X-Skipped-Items")))
        self.assertEqual(names, ["valid.txt"])
        self.assertEqual(skipped[0]["title"], "打包不可用")
        self.assertTrue(skipped[0]["reason"])
        for item_id in (valid, invalid):
            self.call(f"items/{item_id}/action", {"action": "delete"})
            self.call(f"items/{item_id}/action", {"action": "purge"})

    def test_edit_directory_audit(self):
        key = self.send("move-edit.txt", b"move", title="编辑移动审计")["id"]
        self.send(
            "move-edit.txt",
            b"move",
            title="编辑移动审计",
            id=key,
            revision=1,
            directory_id=self.ids["普教"],
        )
        actions = [a["action"] for a in self.call("audit") if a["target_id"] == key]
        self.assertIn("移动知识", actions)
        self.assertNotIn("编辑知识", actions)
        detail = self.call("items/" + key)
        self.assertEqual(detail["directory_id"], self.ids["普教"])
        self.call(f"items/{key}/action", {"action": "delete"})
        self.call(f"items/{key}/action", {"action": "purge"})
    def test_image_preview(self):
        from PIL import Image

        buf = io.BytesIO()
        Image.new("RGB", (320, 200), (30, 100, 180)).save(buf, "PNG")
        raw = buf.getvalue()
        key = self.send("预览图片.png", raw, title="图片预览样本")["id"]
        for _ in range(30):
            worker.process()
            state = next(i for i in self.call("library?manage=true")["items"] if i["id"] == key)
            if state["preview_state"] != "pending":
                break
        self.assertEqual(state["preview_state"], "ready")
        self.assertTrue(self.binary("items/" + key + "/file?preview=true").startswith(b"%PDF"))
        self.assertTrue(self.binary("items/" + key + "/thumbnail").startswith(bytes([255, 216])))
        self.assertEqual(self.binary("items/" + key + "/file"), raw)
        self.send("bad.png", b"not an image", status=422)
        self.call(f"items/{key}/action", {"action": "delete"})
        self.call(f"items/{key}/action", {"action": "purge"})

    def test_large_txt_preview_and_index(self):
        lines = [f"第 {i} 行 普通文本内容" for i in range(1, 10001)]
        lines[8999] = "第 9000 行 包含独一无二检索词 星河预览校验"
        raw = ("\n".join(lines) + "\n").encode("utf-8")
        key = self.send("large.txt", raw, title="大文本预览样本")["id"]
        for _ in range(30):
            worker.process()
            state = next(i for i in self.call("library?manage=true")["items"] if i["id"] == key)
            if state["preview_state"] != "pending":
                break
        self.assertEqual(state["preview_state"], "ready")
        self.assertTrue(self.binary("items/" + key + "/file?preview=true").startswith(b"%PDF"))
        self.assertEqual(self.binary("items/" + key + "/file"), raw)
        hits = self.call("search", {"q": "星河预览校验"})["items"]
        self.assertTrue(any(hit["id"] == key for hit in hits))
        self.call(f"items/{key}/action", {"action": "delete"})
        self.call(f"items/{key}/action", {"action": "purge"})

    def test_preview_status_and_failure(self):
        key = self.send("status.txt", b"status text", title="预览状态样本")["id"]
        for _ in range(20):
            worker.process()
            status = self.call("items/" + key + "/preview-status")
            if status["preview_state"] != "pending":
                break
        self.assertEqual(status["preview_state"], "ready")
        detail = self.call("items/" + key)
        self.assertEqual(detail["preview_state"], "ready")
        self.assertEqual(detail["preview_error"], "")
        with worker.engine.begin() as conn:
            set_tenant(conn, conn.scalar(text("SELECT id FROM tenant WHERE code='henan'")))
            conn.execute(
                text("UPDATE knowledge SET preview_state='failed',index_state='failed' WHERE id=:k"),
                {"k": key},
            )
            conn.execute(
                text("UPDATE job SET state='failed',error='文件损坏或格式无法解析' WHERE knowledge_id=:k"),
                {"k": key},
            )
        detail = self.call("items/" + key)
        self.assertEqual(detail["preview_state"], "failed")
        self.assertEqual(detail["preview_error"], "文件损坏或格式无法解析")
        self.call(f"items/{key}/action", {"action": "retry"})
        status = self.call("items/" + key + "/preview-status")
        self.assertEqual(status["preview_state"], "pending")
        self.call(f"items/{key}/action", {"action": "delete"})
        self.call(f"items/{key}/action", {"action": "purge"})

    def test_multisheet_preview_rows(self):
        wb = Workbook()
        ws = wb.active
        ws.title = "长表"
        ws.append(["序号", "内容"])
        for i in range(1, 260):
            ws.append([i, f"长表行 {i}"])
        ws2 = wb.create_sheet("附表")
        ws2.append(["字段", "值"])
        ws2.append(["唯一附表词", "第二表内容"])
        buf = io.BytesIO()
        wb.save(buf)
        key = self.send("multi.xlsx", buf.getvalue(), title="多表预览样本")["id"]
        for _ in range(40):
            worker.process()
            det = self.call("items/" + key)
            if det.get("sheets"):
                break
        names = {r["locator"]["sheet"] for r in det["sheets"]}
        self.assertEqual(names, {"长表", "附表"})
        long_rows = [r for r in det["sheets"] if r["locator"]["sheet"] == "长表"]
        self.assertTrue(0 < len(long_rows) <= 200)
        self.assertTrue(any(r["locator"]["sheet"] == "附表" for r in det["sheets"]))
        self.call(f"items/{key}/action", {"action": "delete"})
        self.call(f"items/{key}/action", {"action": "purge"})

    def test_download_update_notice(self):
        key = self.send("old.txt", b"old")["id"]
        path = f"items/{key}/file"

        def updated():
            return next(i["download_updated"] for i in self.call("library")["items"] if i["id"] == key)

        self.binary(path)
        self.assertFalse(updated())
        self.send("new.txt", b"new", id=key, revision=1)
        self.assertTrue(updated())
        self.assertEqual(self.binary(path), b"new")
        self.assertFalse(updated())

    def test_replace_refreshes_preview(self):
        key = self.send("v1.txt", b"first preview", title="预览替换样本")["id"]
        for _ in range(20):
            worker.process()
            status = self.call("items/" + key + "/preview-status")
            if status["preview_state"] != "pending":
                break
        old_preview = self.binary("items/" + key + "/file?preview=true")
        self.send("v2.txt", b"second preview changed", id=key, revision=1)
        self.assertEqual(self.call("items/" + key)["preview_state"], "pending")
        self.binary("items/" + key + "/file?preview=true", status=404)
        for _ in range(20):
            worker.process()
            status = self.call("items/" + key + "/preview-status")
            if status["preview_state"] != "pending":
                break
        self.assertEqual(status["preview_state"], "ready")
        new_preview = self.binary("items/" + key + "/file?preview=true")
        self.assertNotEqual(new_preview, old_preview)
        self.call(f"items/{key}/action", {"action": "delete"})
        self.call(f"items/{key}/action", {"action": "purge"})

    def test_prd_search_facets(self):
        types = {t["name"]: t["id"] for t in self.call("library")["types"]}
        ids = []
        for name in ("解决方案", "软硬件配单"):
            for j in range(2):
                ids.append(self.send(kind="article", title=f"验收{name}{j}", body="资料正文",
                                     type_id=types[name])["id"])
        self.send(kind="article", title="其他业务", body="资料正文",
                  directory_id=self.ids["普教"], type_id=types["软硬件配单"])

        def hits(q, omit=None):
            data = self.call("search", {"q": q, "omit": omit or []})
            return {r["id"] for r in data["items"] if r["id"] in ids}

        self.assertEqual(hits("执法办案 配单"), set(ids[2:]))
        self.assertEqual(hits("执法办案 方案和配单"), set(ids))
        self.assertEqual(hits("执法办案 配单", ["软硬件配单"]), set(ids))
        self.assertFalse(self.call("search", {"q": "执法办案 XYZ999"})["items"])

    def test_prd_hidden_mcp_and_discard(self):
        live = self.call("agent")["values"]
        self.call("agent/save", dict(live, mcp=False))
        self.call("agent?draft=true", user="zhaochen", status=403)
        self.call("agent/discard", live)
        self.assertEqual(self.call("agent")["values"], live)
        self.call("agent/save", dict(live, mcp=False))
        self.call("agent/publish", dict(live, mcp=False))
        self.assertNotIn("address", self.call("agent", user="zhaochen")["values"])
        self.call("agent/save", live)
        self.call("agent/publish", live)

    def test_prd_mcp_responses(self):
        from app.agent import check_mcp
        from urllib.error import URLError

        for response, expected, names in [
            ({"result": {"tools": [{"name": "search"}]}}, "连接成功", ["search"]),
            (URLError(TimeoutError()), "连接超时", []),
            (HTTPError("", 403, "", {}, None), "授权失败 HTTP 403", []),
            ({"result": {"tools": []}}, "已连接，无可用工具", []),
            ({"result": {"tools": [{}]}}, "服务不可用或响应格式错误", []),
        ]:
            with patch("app.agent.post", side_effect=[{"result": {}}, response]):
                r = check_mcp("https://example.invalid/mcp")
                self.assertEqual(r["stage"], "工具发现")
                self.assertEqual(r["status"], expected)
                self.assertEqual([t["name"] for t in r["tools"]], names)
                self.assertGreaterEqual(r["ms"], 0)

    def test_prd_receipt_required(self):
        from app.agent import Guide, manage
        from unittest.mock import MagicMock
        from fastapi import HTTPException

        guide = Guide()
        with patch("app.agent.workspace") as ws, patch("app.agent.setting", return_value="mock"), \
                patch("app.agent.config", return_value=guide.model_dump(mode="json")), \
                patch("app.agent.post") as post:
            ws.return_value.__enter__.return_value = (MagicMock(admin=True), None)
            for invalid in [None, {}, {"kind": "skill", "ok": True}]:
                post.return_value = invalid
                with self.assertRaises(HTTPException) as error:
                    manage("sync-mcp", guide, None)
                self.assertEqual(error.exception.status_code, 502)

    def test_nested_import_conflicts_and_retry(self):
        paths = ["专项/下级/a.txt", "专项/下级/b.txt", "专项/下级/c.txt"]
        batch = self.call("batches", {"paths": paths})["id"]

        def submit(row, data, **extra):
            return self.send(
                paths[row - 1].split("/")[-1], data, title=f"专项{row}",
                nested=True, row=row, batch=batch, **extra
            )

        original = submit(1, b"nested original")["id"]
        self.assertEqual(submit(2, b"nested original")["result"], "skipped")
        self.assertEqual(submit(3, b"")["result"], "failed")
        submit(1, b"changed", status=409)
        self.assertEqual(submit(3, b"retry success")["result"], "created")
        rows = self.call("batches")[0]["items"]
        self.assertEqual([r["result"] for r in rows], ["created", "skipped", "created"])
        item = next(i for i in self.call("library")["items"] if i["id"] == original)
        names = {n["name"] for n in self.call("workspace")["nodes"] if n["id"] in item["locations"]}
        self.assertTrue({"执法办案", "专项", "下级"} <= names)
        for policy, expected in [("skip", "skipped"), ("rename", "created")]:
            batch = self.call("batches", {"paths": paths[:1]})["id"]
            self.assertEqual(submit(1, b"other text", conflict=policy)["result"], expected)
        self.assertEqual(self.binary("items/" + original + "/file"), b"nested original")

    def test_import_authority_after_revocation(self):
        account = self.accounts["zhaochen"]
        grants = [{"role": "file", "directory_id": self.ids[n]} for n in ("执法办案", "普教")]
        self.write("accounts", **dict(account, grants=grants))
        try:
            batch = self.call("batches", {"paths": ["old.txt"]}, user="zhaochen")["id"]
            self.write("accounts", **dict(account, grants=grants[1:]))
            self.send("old.txt", b"revoked", user="zhaochen", batch=batch, row=1, status=403)
            self.send("old.txt", b"revoked", user="zhaochen", status=403)
            self.send("old.txt", b"revoked", user="wangxue", batch=batch, row=1, status=404)
            self.send("allowed.txt", b"retained", user="zhaochen", directory_id=self.ids["普教"])
            for user in ("wangxue", "zhangwei"):
                self.send("outside.txt", b"outside", directory_id=self.ids["普教"], user=user, status=403)
        finally:
            self.write("accounts", **account)

    def test_ambiguous_import_paths(self):
        self.call("batches", {"paths": ["a.txt", "a.txt"]}, status=422)

    def test_reference_does_not_grant_original_access(self):
        key = self.send("school.txt", b"school original", directory_id=self.ids["普教"])["id"]
        path = "items/" + key
        self.call(path + "/action", {"action": "reference", "target": self.ids["执法办案"]})
        for user in ("wangxue", "zhangwei"):
            self.call(path, user=user)
            self.call(path + "?edit=true", user=user, status=403)
            self.call(path + "/action", {"action": "offline"}, user=user, status=403)
            managed = self.call("library?manage=true", user=user)["items"]
            self.assertNotIn(key, [item["id"] for item in managed])
        for route in ("library?manage=true", "batches", "agent?draft=true", "audit"):
            self.call(route, user="zhaochen", status=403)
