"""In-memory TTL cache for medical web searches and fetched page content.

Implements a thread-safe caching layer with strict expiration policy,
preventing redundant external network requests and respecting rate limits.
"""

from __future__ import annotations

import threading
import time
from typing import Any, Dict, Optional, Tuple


class WebEvidenceCache:
    """Thread-safe time-to-live (TTL) cache for retrieved medical pages and searches."""

    def __init__(self, default_ttl_seconds: int = 3600, max_entries: int = 500):
        self._default_ttl = default_ttl_seconds
        self._max_entries = max_entries
        self._store: Dict[str, Tuple[Any, float]] = {}  # key -> (value, expiry_timestamp)
        self._lock = threading.Lock()

    def get(self, key: str) -> Optional[Any]:
        """Retrieves an item if present and unexpired."""
        with self._lock:
            if key not in self._store:
                return None
            val, expiry = self._store[key]
            if time.time() > expiry:
                del self._store[key]
                return None
            return val

    def set(self, key: str, value: Any, ttl_seconds: Optional[int] = None) -> None:
        """Stores an item with an expiration timestamp."""
        ttl = ttl_seconds if ttl_seconds is not None else self._default_ttl
        expiry = time.time() + ttl

        with self._lock:
            # Simple LRU-like eviction if full
            if len(self._store) >= self._max_entries and key not in self._store:
                # Evict oldest entry
                oldest_key = min(self._store.keys(), key=lambda k: self._store[k][1])
                del self._store[oldest_key]

            self._store[key] = (value, expiry)

    def invalidate(self, key: str) -> bool:
        """Removes a specific key from cache."""
        with self._lock:
            return bool(self._store.pop(key, None))

    def clear(self) -> None:
        """Clears all cached items."""
        with self._lock:
            self._store.clear()

    def size(self) -> int:
        """Returns the number of active, unexpired cached items."""
        with self._lock:
            now = time.time()
            return sum(1 for _, expiry in self._store.values() if expiry > now)


# Global singleton cache instance
GLOBAL_WEB_CACHE = WebEvidenceCache(default_ttl_seconds=3600, max_entries=500)
