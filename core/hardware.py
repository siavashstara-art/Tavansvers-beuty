import os
import platform
import shutil
from dataclasses import dataclass, field
from typing import Any, Dict, Tuple


@dataclass
class HardwareInfo:
    os_name: str = ""
    arch: str = ""
    cpu_count: int = 0
    total_ram_mb: int = 0
    free_ram_mb: int = 0
    has_gpu: bool = False
    gpu_info: str = ""
    python_version: str = ""
    extra: Dict[str, Any] = field(default_factory=dict)

    def summary(self) -> str:
        return "\n".join([
            f"OS: {self.os_name}",
            f"Arch: {self.arch}",
            f"CPU cores: {self.cpu_count}",
            f"RAM total: {self.total_ram_mb} MB",
            f"RAM free: {self.free_ram_mb} MB",
            f"GPU: {'yes' if self.has_gpu else 'no'} {self.gpu_info}".rstrip(),
            f"Python: {self.python_version}",
        ])


def _read_proc_meminfo() -> Tuple[int, int]:
    total = free = 0
    try:
        with open("/proc/meminfo", "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("MemTotal:"):
                    total = int(line.split()[1]) // 1024
                elif line.startswith("MemAvailable:"):
                    free = int(line.split()[1]) // 1024
    except OSError:
        pass
    return total, free


def _detect_gpu() -> Tuple[bool, str]:
    if shutil.which("nvidia-smi"):
        return True, "nvidia-smi detected"
    if os.path.exists("/dev/kgsl-3d0") or os.path.exists("/dev/mali0"):
        return True, "mobile GPU device detected"
    if os.path.exists("/dev/dri"):
        return True, "/dev/dri present"
    return False, ""


def detect() -> HardwareInfo:
    total, free = _read_proc_meminfo()
    has_gpu, gpu_info = _detect_gpu()
    return HardwareInfo(
        os_name=platform.system(),
        arch=platform.machine(),
        cpu_count=os.cpu_count() or 0,
        total_ram_mb=total,
        free_ram_mb=free,
        has_gpu=has_gpu,
        gpu_info=gpu_info,
        python_version=platform.python_version(),
    )
