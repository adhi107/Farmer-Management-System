import logging
import re
from typing import Any, Dict, List, Optional
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from app.core.config import settings

logger = logging.getLogger("rythuconnect.database")

def to_object_id(id_val: Any) -> Any:
    if isinstance(id_val, str) and ObjectId.is_valid(id_val):
        return ObjectId(id_val)
    return id_val

def id_filter(id_val: Any) -> dict:
    if isinstance(id_val, str) and ObjectId.is_valid(id_val):
        return {"$or": [{"_id": ObjectId(id_val)}, {"_id": id_val}]}
    return {"_id": id_val}

class DatabaseManager:
    client: Optional[AsyncIOMotorClient] = None
    db: Optional[AsyncIOMotorDatabase] = None
    _in_memory_collections: Dict[str, List[Dict[str, Any]]] = {}
    is_connected: bool = False

    async def connect(self):
        try:
            logger.info(f"Connecting to MongoDB at {settings.MONGODB_URI}...")
            self.client = AsyncIOMotorClient(
                settings.MONGODB_URI,
                serverSelectionTimeoutMS=2000
            )
            # Test ping
            await self.client.admin.command('ping')
            self.db = self.client[settings.MONGODB_DB_NAME]
            self.is_connected = True
            logger.info("MongoDB connection successfully established.")
        except Exception as e:
            logger.warning(f"MongoDB not reachable ({e}). Initializing In-Memory High-Speed Mock Engine for local verification.")
            self.is_connected = False
            self.db = None

    async def close(self):
        if self.client:
            self.client.close()
            logger.info("MongoDB connection closed.")

    def get_collection(self, name: str):
        if self.is_connected and self.db is not None:
            return self.db[name]
        return InMemoryCollection(name, self._in_memory_collections)

class InMemoryCollection:
    """Production-grade In-Memory query emulator for zero-dependency tests & offline mode"""
    def __init__(self, name: str, storage: Dict[str, List[Dict[str, Any]]]):
        self.name = name
        self.storage = storage
        if name not in self.storage:
            self.storage[name] = []

    async def find_one(self, filter: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        items = self.storage[self.name]
        for item in items:
            if self._matches(item, filter):
                import copy
                return copy.deepcopy(item)
        return None

    def find(self, filter: Optional[Dict[str, Any]] = None):
        filter = filter or {}
        items = [i for i in self.storage[self.name] if self._matches(i, filter)]
        return InMemoryCursor(items)

    async def insert_one(self, document: Dict[str, Any]):
        import uuid
        import copy
        doc = copy.deepcopy(document)
        if "_id" not in doc:
            doc["_id"] = str(uuid.uuid4())
        self.storage[self.name].append(doc)
        class InsertResult:
            inserted_id = doc["_id"]
        return InsertResult()

    async def update_one(self, filter: Dict[str, Any], update: Dict[str, Any], upsert: bool = False):
        item = await self.find_one(filter)
        if item:
            idx = next(i for i, v in enumerate(self.storage[self.name]) if v["_id"] == item["_id"])
            if "$set" in update:
                self.storage[self.name][idx].update(update["$set"])
            if "$inc" in update:
                for k, v in update["$inc"].items():
                    current = self.storage[self.name][idx].get(k, 0)
                    self.storage[self.name][idx][k] = current + v
            if "$push" in update:
                for k, v in update["$push"].items():
                    self.storage[self.name][idx].setdefault(k, []).append(v)
            class UpdateResult:
                matched_count = 1
                modified_count = 1
            return UpdateResult()
        elif upsert:
            new_doc = filter.copy()
            if "$set" in update:
                new_doc.update(update["$set"])
            await self.insert_one(new_doc)
            class UpsertResult:
                matched_count = 0
                modified_count = 1
            return UpsertResult()
        class NoUpdateResult:
            matched_count = 0
            modified_count = 0
        return NoUpdateResult()

    async def delete_one(self, filter: Dict[str, Any]):
        item = await self.find_one(filter)
        if item:
            self.storage[self.name] = [i for i in self.storage[self.name] if i["_id"] != item["_id"]]
            class DeleteResult:
                deleted_count = 1
            return DeleteResult()
        class NoDeleteResult:
            deleted_count = 0
        return NoDeleteResult()

    async def count_documents(self, filter: Dict[str, Any]) -> int:
        return len([i for i in self.storage[self.name] if self._matches(i, filter)])

    async def create_index(self, keys: Any, **kwargs):
        pass

    def _field_values(self, value: Any, path: list[str]) -> list[Any]:
        if not path:
            return [value]
        if isinstance(value, list):
            return [match for item in value for match in self._field_values(item, path)]
        if isinstance(value, dict) and path[0] in value:
            return self._field_values(value[path[0]], path[1:])
        return []

    def _matches(self, doc: Dict[str, Any], filter: Dict[str, Any]) -> bool:
        for k, v in filter.items():
            if k == "$or":
                if not any(self._matches(doc, branch) for branch in v):
                    return False
            elif k == "$and":
                if not all(self._matches(doc, branch) for branch in v):
                    return False
            elif isinstance(v, dict):
                if "$regex" in v:
                    flags = re.IGNORECASE if "i" in v.get("$options", "") else 0
                    if not any(re.search(v["$regex"], str(value), flags) for value in self._field_values(doc, k.split("."))):
                        return False
                if "$gte" in v and doc.get(k, 0) < v["$gte"]:
                    return False
                if "$lte" in v and doc.get(k, 0) > v["$lte"]:
                    return False
                if "$in" in v and doc.get(k) not in v["$in"]:
                    return False
                if "$ne" in v and doc.get(k) == v["$ne"]:
                    return False
            elif not any(str(value) == str(v) for value in self._field_values(doc, k.split(".")) or [None]):
                return False
        return True

class InMemoryCursor:
    def __init__(self, items: List[Dict[str, Any]]):
        self._items = items
        self._skip_val = 0
        self._limit_val = None

    def sort(self, key_or_list: Any, direction: int = 1):
        fields = [(key_or_list, direction)] if isinstance(key_or_list, str) else key_or_list
        for field, order in reversed(fields):
            self._items.sort(key=lambda item: (item.get(field) is not None, item.get(field)), reverse=(order == -1))
        return self

    def skip(self, count: int):
        self._skip_val = count
        return self

    def limit(self, count: int):
        self._limit_val = count
        return self

    async def to_list(self, length: Optional[int] = None) -> List[Dict[str, Any]]:
        start = self._skip_val
        end = start + (self._limit_val if self._limit_val is not None else len(self._items))
        if length is not None:
            end = min(end, start + length)
        import copy
        return copy.deepcopy(self._items[start:end])

db_manager = DatabaseManager()
