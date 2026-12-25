"""TAVANAverse Beauty - 19 specialized engines registry."""
from typing import Dict, Type
from core.contracts import BaseEngine

_ENGINES: Dict[str, Type[BaseEngine]] = {}


def register_engine(engine_id: str, cls: Type[BaseEngine]):
    _ENGINES[engine_id] = cls


def list_engines():
    return list(_ENGINES.keys())


def get_engine(engine_id: str):
    return _ENGINES.get(engine_id)
