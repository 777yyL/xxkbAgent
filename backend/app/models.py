"""Outbound calls are enabled only by operator-supplied endpoints."""

import json
import math
import os
from pathlib import Path
from urllib.request import Request, urlopen


def setting(name):
    return os.getenv(name, "").strip()


def secret(name):
    path = Path("/run/enterprise") / name
    return path.read_text().strip() if path.is_file() else ""


def post(url, data, key="", timeout=20):
    headers = {"Content-Type": "application/json"}
    if key:
        headers["Authorization"] = "Bearer " + key
    req = Request(url, data=json.dumps(data).encode(), headers=headers)
    with urlopen(req, timeout=timeout) as response:
        return json.loads(response.read(16 * 1024**2))


def model(name, route, **payload):
    base = setting("MODEL_BASE_URL")
    if not base or not setting(name):
        return None
    return post(
        base.rstrip("/") + "/" + route,
        dict(model=setting(name), **payload),
        secret("model_key"),
    )


def embeddings(texts):
    data = model("EMBED_MODEL", "embeddings", input=texts)
    if not data:
        return []
    vectors = [
        item["embedding"] for item in sorted(data["data"], key=lambda x: x["index"])
    ]
    if len(vectors) != len(texts) or not all(
        v and all(math.isfinite(x) for x in v) for v in vectors
    ):
        raise ValueError("Invalid embedding")
    return vectors
