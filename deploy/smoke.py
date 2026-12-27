"""Small, read-only catalogue concurrency check on a loopback test instance."""

import json
import statistics
import sys
from concurrent.futures import ThreadPoolExecutor
from time import perf_counter
from urllib.request import Request, urlopen

base = f"http://127.0.0.1:{int(sys.argv[1])}/api/"
users = json.load(urlopen(base + "local/users", timeout=10))
user = next(u for u in users if u["oa_id"] == "zhaochen")
token = json.load(urlopen(base + "local/login/" + user["id"], data=b"", timeout=10))[
    "token"
]


def read(_):
    start = perf_counter()
    req = Request(base + "library", headers={"Authorization": "Bearer " + token})
    with urlopen(req, timeout=20) as res:
        data = json.load(res)
    return round((perf_counter() - start) * 1000), len(data["items"])


for workers in [5, 15, 50]:
    with ThreadPoolExecutor(max_workers=workers) as pool:
        results = list(pool.map(read, range(100)))
    times = sorted(t for t, _ in results)
    print(
        workers,
        len(times),
        results[0][1],
        statistics.median(times),
        times[94],
        max(times),
    )
