"""Unified smoke & contract test across ALL 19 Python engine modules."""
import importlib
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from core.contracts import BaseEngine, EngineCapabilities

ALL_19_ENGINES = [
    ("face-transformation", "engines.face_transformation", "FaceTransformationEngine", True, False),
    ("body-transformation", "engines.body_transformation", "BodyTransformationEngine", True, False),
    ("beauty-makeup", "engines.beauty_makeup", "BeautyMakeupEngine", True, False),
    ("hair-hairstyle", "engines.hair_hairstyle", "HairHairstyleEngine", True, False),
    ("skin-transformation", "engines.skin_transformation", "SkinTransformationEngine", True, False),
    ("fashion-virtual-tryon", "engines.fashion_virtual_tryon", "FashionVirtualTryonEngine", False, True),
    ("accessories-styling", "engines.accessories_styling", "AccessoriesStylingEngine", True, False),
    ("avatar-production", "engines.avatar_production", "AvatarProductionEngine", True, False),
    ("user-avatar-customization", "engines.user_avatar_customization", "UserAvatarCustomizationEngine", True, False),
    ("photo-transformation", "engines.photo_transformation", "PhotoTransformationEngine", True, False),
    ("video-transformation", "engines.video_transformation", "VideoTransformationEngine", True, True),
    ("motion-tracking", "engines.motion_tracking", "MotionTrackingEngine", True, False),
    ("continuous-morph", "engines.continuous_morph", "ContinuousMorphEngine", False, True),
    ("privacy-protection", "engines.privacy_protection", "PrivacyProtectionEngine", True, False),
    ("clinic-simulation", "engines.clinic_simulation", "ClinicSimulationEngine", True, False),
    ("ai-generation", "engines.ai_generation", "AIGenerationEngine", False, True),
    ("voice-character", "engines.voice_character", "VoiceCharacterEngine", False, True),
    ("api-sdk", "engines.api_sdk", "ApiSdkEngine", True, False),
    ("media-library", "engines.media_library", "MediaLibraryEngine", True, False),
]


def test_all_19_engines():
    import os
    import tempfile

    assert len(ALL_19_ENGINES) == 19
    seen_ids = set()
    sqlite_engines = {
        "media-library",
        "clinic-simulation",
        "user-avatar-customization",
        "motion-tracking",
    }

    with tempfile.TemporaryDirectory(prefix="tavana_test_") as tmp_dir:
        for expected_id, module_name, class_name, exp_local, exp_remote in ALL_19_ENGINES:
            assert expected_id not in seen_ids, f"Duplicate engine ID: {expected_id}"
            seen_ids.add(expected_id)

            mod = importlib.import_module(module_name)
            cls = getattr(mod, class_name)
            assert issubclass(cls, BaseEngine), f"{class_name} must inherit from BaseEngine"

            if expected_id in sqlite_engines:
                instance = cls(db_path=os.path.join(tmp_dir, f"{expected_id}.db"))
            else:
                instance = cls()

            caps = instance.capabilities()
            assert isinstance(caps, EngineCapabilities)
            assert caps.name == expected_id, f"Expected {expected_id}, got {caps.name}"
            assert caps.supports_local is exp_local, f"{expected_id} supports_local mismatch"
            assert caps.supports_remote is exp_remote, f"{expected_id} supports_remote mismatch"

            if not exp_local:
                try:
                    instance.run_local({"dummy": True})
                    raise AssertionError(f"{expected_id} must raise NotImplementedError locally")
                except NotImplementedError:
                    pass

    print(f"[PASS] Unified contract test verified all {len(ALL_19_ENGINES)}/19 engines.")


if __name__ == "__main__":
    test_all_19_engines()
