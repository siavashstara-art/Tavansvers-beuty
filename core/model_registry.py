"""Model Registry — لایه ثبت و بارگذاری مدل‌ها.
هر موتور مدلش را از اینجا می‌گیرد. مدل‌ها اختیاری هستند؛
اگر مدلی موجود نباشد، موتور به حالت fallback می‌رود.
"""
from dataclasses import dataclass, field
from typing import Callable, Dict, Optional, Any


@dataclass
class ModelSpec:
    name: str
    engine: str
    kind: str  # "opencv", "mediapipe", "onnx", "tflite", "api", "python-lib"
    license: str
    size_mb: float
    mobile_ok: bool
    gpu_ok: bool
    loader: Optional[Callable[[], Any]] = None
    notes: str = ""


class ModelRegistry:
    def __init__(self):
        self._specs: Dict[str, ModelSpec] = {}
        self._loaded: Dict[str, Any] = {}

    def register(self, spec: ModelSpec):
        self._specs[spec.name] = spec

    def get_spec(self, name: str) -> Optional[ModelSpec]:
        return self._specs.get(name)

    def load(self, name: str) -> Any:
        if name in self._loaded:
            return self._loaded[name]
        spec = self._specs.get(name)
        if not spec or not spec.loader:
            return None
        obj = spec.loader()
        self._loaded[name] = obj
        return obj

    def list_all(self):
        return list(self._specs.values())

    def list_by_engine(self, engine: str):
        return [s for s in self._specs.values() if s.engine == engine]


def build_default_registry() -> ModelRegistry:
    """ثبت مدل‌های پیش‌فرض (همه اختیاری)."""
    reg = ModelRegistry()

    # --- Pillow (برای photo/skin/beauty) ---
    def _load_pillow():
        try:
            from PIL import Image
            return Image
        except ImportError:
            return None

    reg.register(ModelSpec(
        name="pillow", engine="photo-transformation",
        kind="python-lib", license="HPND (PIL Software License)",
        size_mb=3, mobile_ok=True, gpu_ok=False,
        loader=_load_pillow, notes="پایه ویرایش تصویر"
    ))

    # --- OpenCV ---
    def _load_cv2():
        try:
            import cv2
            return cv2
        except ImportError:
            return None

    reg.register(ModelSpec(
        name="opencv", engine="photo-transformation",
        kind="python-lib", license="Apache 2.0",
        size_mb=60, mobile_ok=True, gpu_ok=False,
        loader=_load_cv2, notes="پردازش تصویر پایه"
    ))

    # --- MediaPipe FaceMesh (beauty, face, makeup) ---
    def _load_facemesh():
        try:
            import mediapipe as mp
            return mp.solutions.face_mesh.FaceMesh(
                static_image_mode=True, max_num_faces=1,
                refine_landmarks=True, min_detection_confidence=0.5)
        except Exception:
            return None

    reg.register(ModelSpec(
        name="mediapipe_facemesh", engine="face-transformation",
        kind="mediapipe", license="Apache 2.0",
        size_mb=4, mobile_ok=True, gpu_ok=True,
        loader=_load_facemesh, notes="468 landmark صورت"
    ))

    # --- MediaPipe Pose (body, motion) ---
    def _load_pose():
        try:
            import mediapipe as mp
            return mp.solutions.pose.Pose(
                static_image_mode=True, model_complexity=0,
                min_detection_confidence=0.5)
        except Exception:
            return None

    reg.register(ModelSpec(
        name="mediapipe_pose", engine="body-transformation",
        kind="mediapipe", license="Apache 2.0",
        size_mb=6, mobile_ok=True, gpu_ok=True,
        loader=_load_pose, notes="33 keypoint بدن"
    ))

    return reg
