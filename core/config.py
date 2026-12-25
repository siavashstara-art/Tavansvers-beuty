import os
from dataclasses import dataclass

MODE_AUTO = "auto"
MODE_MOBILE = "mobile"
MODE_GPU = "gpu"
VALID_MODES = (MODE_AUTO, MODE_MOBILE, MODE_GPU)


@dataclass
class Config:
    mode: str = MODE_AUTO
    gpu_server_url: str = ""
    gpu_server_token: str = ""
    gpu_timeout_sec: int = 120
    max_ram_mb_local: int = 2048
    prefer_cpu: bool = True
    log_level: str = "INFO"


def load_config() -> Config:
    mode = os.environ.get("TAVANA_MODE", MODE_AUTO).strip().lower()
    if mode not in VALID_MODES:
        raise ValueError(f"Invalid TAVANA_MODE={mode!r}. Expected one of {VALID_MODES}.")
    return Config(
        mode=mode,
        gpu_server_url=os.environ.get("TAVANA_GPU_URL", ""),
        gpu_server_token=os.environ.get("TAVANA_GPU_TOKEN", ""),
        gpu_timeout_sec=int(os.environ.get("TAVANA_GPU_TIMEOUT", "120")),
        max_ram_mb_local=int(os.environ.get("TAVANA_MAX_RAM_MB", "2048")),
        prefer_cpu=os.environ.get("TAVANA_PREFER_CPU", "1") == "1",
        log_level=os.environ.get("TAVANA_LOG_LEVEL", "INFO"),
    )
