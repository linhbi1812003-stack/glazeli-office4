"""Small helpers for the JSON files in data/ (thread-safe, atomic writes)."""
import json
import os
import tempfile
import threading
from pathlib import Path

from .config import DATA_DIR

_lock = threading.RLock()


def read_json(name: str, default=None):
    path = DATA_DIR / name
    with _lock:
        if not path.exists():
            return default
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            raise ValueError(f"File data/{name} bị lỗi JSON: {exc}") from exc


def write_json_atomic(name: str, data) -> None:
    path = DATA_DIR / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with _lock:
        fd, tmp = tempfile.mkstemp(dir=path.parent, suffix=".tmp")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(data, fh, ensure_ascii=False, indent=2)
            os.replace(tmp, path)
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)


def locked():
    """Use `with locked():` around a read-modify-write cycle."""
    return _lock
