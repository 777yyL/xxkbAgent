"""One PostgreSQL listener per API process. Browsers receive invalidations only."""

import asyncio
import logging
from contextlib import asynccontextmanager, suppress

import psycopg
from fastapi import Request
from fastapi.responses import StreamingResponse
from starlette.concurrency import run_in_threadpool

from app.access import engine, router, workspace


async def listen(subscribers):
    params = engine.url.translate_connect_args(username="user", database="dbname")
    while True:
        try:
            async with await psycopg.AsyncConnection.connect(
                **params, autocommit=True, connect_timeout=3
            ) as conn:
                await conn.execute("LISTEN hn_access")
                # Reconcile changes committed during a listener outage.
                for event in subscribers:
                    event.set()
                async for notification in conn.notifies():
                    for event, tenant_id in subscribers.items():
                        if tenant_id is None or tenant_id == notification.payload:
                            event.set()
        except psycopg.Error:
            logging.getLogger(__name__).warning("Access listener reconnecting")
            await asyncio.sleep(2)


@asynccontextmanager
async def lifespan(app):
    app.state.subscribers = {}
    task = asyncio.create_task(listen(app.state.subscribers))
    try:
        yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task


def current(request):
    with workspace(request) as (scope, version):
        return str(scope.tid), version


@router.get("/access/events")
async def events(request: Request):
    subscribers = request.app.state.subscribers
    event = asyncio.Event()
    # Register before reading the revision so a concurrent commit cannot be lost.
    subscribers[event] = None
    try:
        tenant_id, version = await run_in_threadpool(current, request)
        subscribers[event] = tenant_id
    except BaseException:
        subscribers.pop(event, None)
        raise

    async def stream():
        try:
            yield f"data: {version}\n\n"
            for _ in range(20):
                try:
                    await asyncio.wait_for(event.wait(), timeout=15)
                except asyncio.TimeoutError:
                    yield ": heartbeat\n\n"
                else:
                    event.clear()
                    yield "data: refresh\n\n"
        finally:
            subscribers.pop(event, None)

    return StreamingResponse(
        stream(), media_type="text/event-stream",
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )
