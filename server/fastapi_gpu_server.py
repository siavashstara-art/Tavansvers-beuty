"""TAVANAverse Beauty — FastAPI GPU Job Queue Server (Photo Engine v1).

Architecture:
- Async single-worker GPU queue (`asyncio.Queue`) preventing VRAM contention.
- Server-side secrets only (`TAVANA_GPU_TOKEN` / vendor keys stay in env).
- Explicit customer consent required (`consent_granted=true`) on every upload.
- Validates image MIME type, magic bytes, and 12 MB ceiling before queuing.
- Confines temporary uploads to a dedicated temp dir with strict path checks.
- Deletes every customer source file in a `finally:` block immediately after
  processing (whether success or failure) and reports `source_deleted: true`.
- Auto-expires finished in-memory outputs after `TAVANA_RESULT_TTL_SEC` (180s).
- Never fabricates fake AI results: if real GPU models are not installed, jobs
  fail honestly with `GPU_MODEL_NOT_INSTALLED`.

Run:
    pip install -r server/requirements.fastapi.txt
    uvicorn server.fastapi_gpu_server:app --host 0.0.0.0 --port 8080
"""

from __future__ import annotations

import asyncio
import base64
import hmac
import logging
import os
import tempfile
import time
import uuid
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Dict, Literal, Optional

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

logger = logging.getLogger("tavana.gpu")

MAX_IMAGE_BYTES = 12 * 1024 * 1024  # 12 MB hard limit
MAX_QUEUE_SIZE = int(os.environ.get("TAVANA_MAX_QUEUE_SIZE", "20"))
RESULT_TTL_SEC = int(os.environ.get("TAVANA_RESULT_TTL_SEC", "180"))
ALLOWED_MIME_TYPES = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_TASKS = {"enhance", "remove-bg"}
ALLOWED_SCALES = {2, 4}

# Confined temporary directory dedicated to transient customer uploads
BASE_TEMP_DIR = Path(tempfile.mkdtemp(prefix="tavana_photo_gpu_")).resolve()


def _detect_gpu() -> bool:
    try:
        import torch  # type: ignore

        return bool(torch.cuda.is_available())
    except Exception:
        return False


def _detect_rembg() -> bool:
    try:
        import rembg  # type: ignore  # noqa: F401

        return True
    except Exception:
        return False


def _detect_enhance_backend() -> bool:
    try:
        import realesrgan  # type: ignore  # noqa: F401

        return True
    except Exception:
        return False


def _detect_magic_mime(data: bytes) -> Optional[str]:
    """Validate real image magic bytes (do not trust client Content-Type alone)."""
    if len(data) < 12:
        return None
    if data[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


def _safe_temp_path(job_id: str, ext: str) -> Path:
    safe_ext = ext if ext in (".jpg", ".png", ".webp") else ".bin"
    candidate = (BASE_TEMP_DIR / f"{job_id}{safe_ext}").resolve()
    if not candidate.is_relative_to(BASE_TEMP_DIR):
        raise ValueError("Resolved upload path escaped temp directory")
    return candidate


def _ext_for_mime(mime: str) -> str:
    return {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp"}.get(
        mime, ".bin"
    )


def _delete_file_quietly(path: Optional[Path]) -> bool:
    if path is None:
        return True
    try:
        if path.exists() and path.resolve().is_relative_to(BASE_TEMP_DIR):
            path.unlink()
        return not path.exists()
    except Exception as exc:
        logger.warning("Failed to delete temp file %s: %s", path.name, exc)
        return False


def _run_remove_bg(input_bytes: bytes) -> tuple[bytes, str]:
    """Run real background removal via `rembg` when installed on GPU/CPU server."""
    try:
        from rembg import remove  # type: ignore
    except ImportError as exc:
        raise ModelNotInstalledError(
            "مدل حذف پس‌زمینه (rembg) روی سرور نصب نشده است. فعلاً از نسخه آفلاین استفاده کنید."
        ) from exc
    output_bytes = remove(input_bytes)
    if not output_bytes:
        raise RuntimeError("Background removal returned empty output")
    return bytes(output_bytes), "image/png"


def _run_enhance(input_bytes: bytes, scale: int) -> tuple[bytes, str]:
    """Pluggable super-resolution slot (e.g. Real-ESRGAN / SwinIR on GPU).

    Never returns fake or unchanged images when no real model weights are installed.
    """
    if not _detect_enhance_backend():
        raise ModelNotInstalledError(
            "مدل بهبود کیفیت تصویر (Real-ESRGAN) روی سرور GPU نصب نشده است. فعلاً از نسخه آفلاین استفاده کنید."
        )
    # Hook real GPU model inference here when deploying weights on the GPU worker.
    raise ModelNotInstalledError(
        f"پیکربندی وزن‌های مدل بهبود کیفیت ({scale}x) تکمیل نشده است. فعلاً از نسخه آفلاین استفاده کنید."
    )


class ModelNotInstalledError(RuntimeError):
    """Raised honestly when a server task has no real installed AI model."""


PhotoTaskHandler = Callable[[bytes, int], tuple[bytes, str]]

PHOTO_TASK_HANDLERS: Dict[str, PhotoTaskHandler] = {
    "remove-bg": lambda raw, _scale: _run_remove_bg(raw),
    "enhance": lambda raw, scale: _run_enhance(raw, scale),
}


@dataclass
class PhotoJob:
    job_id: str
    task: Literal["enhance", "remove-bg"]
    scale: int
    consent_at: str
    temp_path: Optional[Path]
    status: Literal["queued", "processing", "done", "failed"] = "queued"
    created_at: float = field(default_factory=time.time)
    finished_at: Optional[float] = None
    elapsed_ms: int = 0
    source_deleted: bool = False
    image_b64: Optional[str] = None
    mime_type: Optional[str] = None
    error_code: Optional[str] = None
    error_message: Optional[str] = None


JOBS: Dict[str, PhotoJob] = {}
JOB_QUEUE: asyncio.Queue[str] = asyncio.Queue(maxsize=MAX_QUEUE_SIZE)


def _prune_expired_jobs() -> None:
    now = time.time()
    expired = [
        jid
        for jid, job in JOBS.items()
        if job.finished_at is not None and (now - job.finished_at) > RESULT_TTL_SEC
    ]
    for jid in expired:
        job = JOBS.pop(jid, None)
        if job and job.temp_path:
            _delete_file_quietly(job.temp_path)


def _queue_position(job_id: str) -> int:
    # Snapshot internal deque safely inside single event loop
    queued = list(JOB_QUEUE._queue)  # type: ignore[attr-defined]
    try:
        return queued.index(job_id) + 1
    except ValueError:
        return 0


def _process_job_sync(job: PhotoJob) -> None:
    """Runs inside a thread executor so FastAPI's event loop stays responsive."""
    started = time.perf_counter()
    try:
        if job.temp_path is None or not job.temp_path.exists():
            raise RuntimeError("Temporary source image missing before processing")
        raw_bytes = job.temp_path.read_bytes()
        handler = PHOTO_TASK_HANDLERS.get(job.task)
        if handler is None:
            raise ValueError(f"Unsupported task: {job.task}")
        out_bytes, out_mime = handler(raw_bytes, job.scale)
        job.image_b64 = base64.b64encode(out_bytes).decode("ascii")
        job.mime_type = out_mime
        job.status = "done"
    except ModelNotInstalledError as exc:
        job.status = "failed"
        job.error_code = "GPU_MODEL_NOT_INSTALLED"
        job.error_message = str(exc)
    except Exception as exc:
        logger.exception("Photo job %s failed", job.job_id)
        job.status = "failed"
        job.error_code = "JOB_FAILED"
        job.error_message = f"پردازش تصویر روی سرور ناموفق بود: {exc}"
    finally:
        # Mandatory privacy invariant: always delete customer's original upload
        job.source_deleted = _delete_file_quietly(job.temp_path)
        job.temp_path = None
        job.elapsed_ms = int((time.perf_counter() - started) * 1000)
        job.finished_at = time.time()


async def _gpu_worker_loop() -> None:
    loop = asyncio.get_running_loop()
    while True:
        job_id = await JOB_QUEUE.get()
        try:
            _prune_expired_jobs()
            job = JOBS.get(job_id)
            if job is None or job.status == "failed":
                continue
            job.status = "processing"
            await loop.run_in_executor(None, _process_job_sync, job)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("GPU worker loop error on job %s", job_id)
        finally:
            JOB_QUEUE.task_done()


def _verify_server_token(
    authorization: Optional[str] = Header(default=None),
    x_tavana_token: Optional[str] = Header(default=None, alias="X-Tavana-Token"),
) -> None:
    """Server-side secret check (keys NEVER live inside the Android APK).

    Set `TAVANA_GPU_TOKEN` in server environment variables.
    """
    expected = os.environ.get("TAVANA_GPU_TOKEN", "").strip()
    require_auth = os.environ.get("TAVANA_REQUIRE_AUTH", "1").strip() != "0"

    if not expected:
        if require_auth:
            raise HTTPException(
                status_code=503,
                detail="سرور بدون توکن امنیتی (TAVANA_GPU_TOKEN) راه‌اندازی شده است.",
            )
        return

    provided = (x_tavana_token or "").strip()
    if not provided and authorization and authorization.lower().startswith("bearer "):
        provided = authorization[7:].strip()

    if not provided or not hmac.compare_digest(provided, expected):
        raise HTTPException(status_code=401, detail="unauthorized")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    worker = asyncio.create_task(_gpu_worker_loop())
    if not os.environ.get("TAVANA_GPU_TOKEN", "").strip():
        logger.warning(
            "TAVANA_GPU_TOKEN is not set. Set TAVANA_GPU_TOKEN in server env before production use."
        )
    try:
        yield
    finally:
        worker.cancel()
        try:
            await worker
        except asyncio.CancelledError:
            pass
        # Scrub any remaining transient customer files on shutdown
        for job in list(JOBS.values()):
            _delete_file_quietly(job.temp_path)
        JOBS.clear()
        try:
            if BASE_TEMP_DIR.exists():
                for child in BASE_TEMP_DIR.iterdir():
                    _delete_file_quietly(child)
                BASE_TEMP_DIR.rmdir()
        except Exception:
            pass


app = FastAPI(
    title="TAVANAverse Beauty GPU Queue API",
    version="1.0.0",
    lifespan=lifespan,
)

# Explicit origin allowlist only — never allow wildcard '*' on authenticated job routes.
_raw_origins = os.environ.get("TAVANA_CORS_ORIGINS", "").strip()
_allowed_origins = [
    o.strip() for o in _raw_origins.split(",") if o.strip() and o.strip() != "*"
]
if _allowed_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_allowed_origins,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "X-Tavana-Token"],
        allow_credentials=False,
    )


@app.get("/health")
async def health() -> Dict[str, Any]:
    _prune_expired_jobs()
    return {
        "status": "ok",
        "api_version": "v1",
        "gpu_available": _detect_gpu(),
        "queue_depth": JOB_QUEUE.qsize(),
        "photo_backends": {
            "enhance": _detect_enhance_backend(),
            "remove-bg": _detect_rembg(),
        },
    }


@app.post(
    "/api/v1/jobs/photo",
    status_code=202,
    dependencies=[Depends(_verify_server_token)],
)
async def create_photo_job(
    file: UploadFile = File(...),
    task: str = Form(...),
    consent_granted: str = Form(...),
    consent_at: str = Form(default=""),
    scale: int = Form(default=2),
) -> JSONResponse:
    _prune_expired_jobs()

    if consent_granted.strip().lower() != "true":
        raise HTTPException(
            status_code=400,
            detail="پیش از ارسال عکس، تأیید رضایت مشتری (consent_granted=true) الزامی است.",
        )

    clean_task = task.strip().lower()
    if clean_task not in ALLOWED_TASKS:
        raise HTTPException(status_code=400, detail="نوع عملیات نامعتبر است.")

    if scale not in ALLOWED_SCALES:
        raise HTTPException(status_code=400, detail="مقدار scale باید 2 یا 4 باشد.")

    content_type = (file.content_type or "").lower().split(";", 1)[0].strip()
    if content_type and content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=415, detail="فرمت فایل باید JPEG، PNG یا WebP باشد."
        )

    raw_bytes = await file.read(MAX_IMAGE_BYTES + 1)
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=400, detail="فایل عکس خالی است.")
    if len(raw_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="حجم عکس بیش از ۱۲ مگابایت است.")

    detected_mime = _detect_magic_mime(raw_bytes)
    if detected_mime is None:
        raise HTTPException(status_code=415, detail="محتوای فایل تصویر معتبر نیست.")

    if JOB_QUEUE.full():
        raise HTTPException(
            status_code=429,
            detail="صف GPU موقتاً پر است. چند لحظه دیگر دوباره تلاش کنید یا از نسخه آفلاین استفاده کنید.",
        )

    job_id = uuid.uuid4().hex
    temp_path = _safe_temp_path(job_id, _ext_for_mime(detected_mime))
    temp_path.write_bytes(raw_bytes)

    job = PhotoJob(
        job_id=job_id,
        task=clean_task,  # type: ignore[arg-type]
        scale=scale,
        consent_at=consent_at.strip()[:64],
        temp_path=temp_path,
    )
    JOBS[job_id] = job
    try:
        JOB_QUEUE.put_nowait(job_id)
    except asyncio.QueueFull:
        _delete_file_quietly(temp_path)
        JOBS.pop(job_id, None)
        raise HTTPException(status_code=429, detail="صف GPU پر است.")

    return JSONResponse(
        status_code=202,
        content={
            "job_id": job_id,
            "status": job.status,
            "queue_position": _queue_position(job_id),
        },
    )


@app.get(
    "/api/v1/jobs/{job_id}",
    dependencies=[Depends(_verify_server_token)],
)
async def get_photo_job(job_id: str) -> Dict[str, Any]:
    _prune_expired_jobs()
    if not job_id.isalnum() or len(job_id) != 32:
        raise HTTPException(status_code=400, detail="شناسه کار نامعتبر است.")

    job = JOBS.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="کار مورد نظر یافت نشد یا منقضی شده است.")

    if job.status == "queued":
        return {
            "job_id": job.job_id,
            "status": "queued",
            "queue_position": _queue_position(job.job_id),
        }
    if job.status == "processing":
        return {
            "job_id": job.job_id,
            "status": "processing",
            "queue_position": 0,
        }
    if job.status == "failed":
        return {
            "job_id": job.job_id,
            "status": "failed",
            "source_deleted": job.source_deleted,
            "error_code": job.error_code,
            "error_message": job.error_message,
            "elapsed_ms": job.elapsed_ms,
        }

    return {
        "job_id": job.job_id,
        "status": "done",
        "task": job.task,
        "mime_type": job.mime_type,
        "image_b64": job.image_b64,
        "source_deleted": job.source_deleted,
        "elapsed_ms": job.elapsed_ms,
    }


@app.delete(
    "/api/v1/jobs/{job_id}",
    dependencies=[Depends(_verify_server_token)],
)
async def delete_photo_job(job_id: str) -> Dict[str, Any]:
    if not job_id.isalnum() or len(job_id) != 32:
        raise HTTPException(status_code=400, detail="شناسه کار نامعتبر است.")
    job = JOBS.pop(job_id, None)
    if job is None:
        return {"deleted": False}
    if job.temp_path is not None:
        _delete_file_quietly(job.temp_path)
        job.temp_path = None
    job.image_b64 = None
    return {"deleted": True}
