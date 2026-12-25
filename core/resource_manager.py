import threading


class ResourceManager:
    """Simple thread-safe resource guard for RAM-aware execution."""

    def __init__(self, max_ram_mb: int = 2048, max_parallel: int = 1):
        self.max_ram_mb = max_ram_mb
        self._lock = threading.Lock()
        self._active_jobs = 0
        self._max_parallel = max(1, max_parallel)

    def can_run(self, hw_ram_free_mb: int, min_ram_mb: int) -> bool:
        if hw_ram_free_mb < min_ram_mb:
            return False
        if min_ram_mb > self.max_ram_mb:
            return False
        return True

    def acquire(self) -> bool:
        with self._lock:
            if self._active_jobs >= self._max_parallel:
                return False
            self._active_jobs += 1
            return True

    def release(self) -> None:
        with self._lock:
            if self._active_jobs > 0:
                self._active_jobs -= 1

    def active_jobs(self) -> int:
        with self._lock:
            return self._active_jobs
