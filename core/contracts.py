from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Dict


@dataclass
class EngineCapabilities:
    name: str
    supports_local: bool = True
    supports_remote: bool = False
    min_ram_mb_local: int = 0
    requires_gpu: bool = False
    notes: str = ""


@dataclass
class EngineResult:
    engine: str
    success: bool
    mode_used: str
    payload: Dict[str, Any] = field(default_factory=dict)
    error: str = ""
    elapsed_ms: int = 0


class BaseEngine(ABC):
    """Every specialized engine MUST inherit from this."""

    @abstractmethod
    def capabilities(self) -> EngineCapabilities:
        ...

    @abstractmethod
    def run_local(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Pure local execution (CPU/mobile)."""
        ...

    def run_remote(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Optional GPU-server execution. Default: not supported."""
        raise NotImplementedError("Remote execution not supported by this engine.")
