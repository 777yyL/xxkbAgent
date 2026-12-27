"""HTTP integration tests, for the disposable Compose project only."""

import json
import os
import subprocess
import sys
import time
import unittest
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from app.db import database
from app.seed import seed
from sqlalchemy import text


class HttpCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        engine = database()
        cls.addClassCleanup(engine.dispose)
        with engine.connect() as conn:
            assert conn.scalar(text("SELECT count(*) FROM tenant WHERE code='test'"))
        os.environ["LOCAL_IDENTITIES"] = "1"
        seed()
        proc = subprocess.Popen(
            [
                sys.executable,
                "-m",
                "uvicorn",
                "app.main:app",
                "--port",
                "8901",
                "--log-level",
                "warning",
            ]
        )
        cls.addClassCleanup(proc.wait, 10)
        cls.addClassCleanup(proc.terminate)
        for _ in range(60):
            try:
                urlopen("http://127.0.0.1:8901/api/health", timeout=1).close()
                return
            except URLError:
                time.sleep(0.1)
        raise TimeoutError("API did not start")

    def call(self, endpoint, body=None, user="liming", status=200):
        token = self.tokens.get(user, "")
        request = Request(
            "http://127.0.0.1:8901/api/" + endpoint,
            data=json.dumps(body).encode() if body is not None else None,
            headers={
                "Authorization": "Bearer " + token,
                "Content-Type": "application/json",
            },
        )
        try:
            res = urlopen(request, timeout=5)
        except HTTPError as exc:
            res = exc
        with res:
            self.assertEqual(res.status, status, endpoint)
            return json.load(res)

    def setUp(self):
        self.tokens = {}
        for u in self.call("local/users"):
            self.tokens[u["oa_id"]] = self.call("local/login/" + u["id"], {})["token"]
        snapshot = self.call("workspace")
        self.ids = {n["name"]: n["id"] for n in snapshot["nodes"]}
        self.accounts = {a["oa_id"]: a for a in snapshot["accounts"]}

    def write(self, route="directories", user="liming", status=200, **body):
        if "version" not in body:
            body["version"] = self.call("workspace")["version"]
        return self.call(route, body, user, status)
