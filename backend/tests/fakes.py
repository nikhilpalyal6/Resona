"""In-memory async MongoDB test doubles for isolated Pytest runs."""

from copy import deepcopy
from typing import Any

from bson import ObjectId
from pymongo.errors import DuplicateKeyError


class InMemoryCursor:
    """Minimal async cursor supporting sort() and async iteration."""

    def __init__(self, docs: list[dict[str, Any]]) -> None:
        self._docs = docs

    def sort(self, field: str, direction: int = 1) -> "InMemoryCursor":
        reverse = direction == -1
        self._docs.sort(key=lambda item: item.get(field), reverse=reverse)
        return self

    def __aiter__(self):
        self._iter = iter(self._docs)
        return self

    async def __anext__(self) -> dict[str, Any]:
        try:
            return deepcopy(next(self._iter))
        except StopIteration as exc:
            raise StopAsyncIteration from exc


class InMemoryCollection:
    """Async collection double enforcing basic uniqueness and query matching."""

    def __init__(self, name: str) -> None:
        self.name = name
        self.docs: list[dict[str, Any]] = []
        self.unique_fields: set[str] = set()

    async def create_index(self, keys: list[tuple[str, int]], unique: bool = False, **_kwargs) -> str:
        if unique and len(keys) == 1:
            self.unique_fields.add(keys[0][0])
        return "_".join(field for field, _ in keys)

    @staticmethod
    def _matches(doc: dict[str, Any], query: dict[str, Any]) -> bool:
        return all(doc.get(k) == v for k, v in query.items())

    async def find_one(self, query: dict[str, Any]) -> dict[str, Any] | None:
        for doc in self.docs:
            if self._matches(doc, query):
                return deepcopy(doc)
        return None

    def find(self, query: dict[str, Any]) -> InMemoryCursor:
        matched = [deepcopy(doc) for doc in self.docs if self._matches(doc, query)]
        return InMemoryCursor(matched)

    async def insert_one(self, document: dict[str, Any]):
        doc = deepcopy(document)
        doc.setdefault("_id", ObjectId())
        for u_field in self.unique_fields:
            if u_field in doc and any(d.get(u_field) == doc[u_field] for d in self.docs):
                raise DuplicateKeyError(f"Duplicate value for unique index field '{u_field}'")
        self.docs.append(doc)

        class _InsertResult:
            inserted_id = doc["_id"]

        return _InsertResult()

    async def find_one_and_update(
        self,
        query: dict[str, Any],
        update: dict[str, Any],
        return_document: bool = True,
    ) -> dict[str, Any] | None:
        for idx, doc in enumerate(self.docs):
            if self._matches(doc, query):
                before = deepcopy(doc)
                for key, val in update.get("$set", {}).items():
                    doc[key] = val
                self.docs[idx] = doc
                return deepcopy(doc) if return_document else before
        return None


class InMemoryAsyncDatabase:
    """Dict-like async database exposing collections by name."""

    def __init__(self) -> None:
        self._collections: dict[str, InMemoryCollection] = {}

    def __getitem__(self, name: str) -> InMemoryCollection:
        if name not in self._collections:
            self._collections[name] = InMemoryCollection(name)
        return self._collections[name]
