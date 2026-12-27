"""Internal contract only. No external call is made before provider configuration."""
from typing import Protocol
from uuid import UUID


class KnowledgeBaseProvider(Protocol):
    async def upsert(self, tenant: UUID, library: str, knowledge: UUID,
                     revision: int, content: str) -> str: ...

    async def delete(self, tenant: UUID, library: str, knowledge: UUID,
                     revision: int) -> None: ...

    async def search(self, tenant: UUID, library: str, query: str,
                     limit: int) -> list[tuple[UUID, int, float]]: ...

    async def get_status(self, tenant: UUID, library: str, task: str) -> str: ...
