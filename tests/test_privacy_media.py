"""تست واقعی هر دو موتور privacy-protection و media-library."""
import os
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


def test_privacy():
    from engines.privacy_protection import PrivacyProtectionEngine
    eng = PrivacyProtectionEngine()
    assert eng.capabilities().name == "privacy-protection"
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".bin")
    tmp.write(b"secret-data-12345")
    tmp.close()
    r1 = eng.run_local({"op": "hash", "path": tmp.name})
    assert len(r1["sha256"]) == 64
    r2 = eng.run_local({"op": "isolate", "path": tmp.name})
    assert os.path.isfile(r2["isolated_path"])
    r3 = eng.run_local({"op": "secure_delete", "path": tmp.name, "passes": 2})
    assert r3["deleted"] is True
    assert not os.path.exists(tmp.name)
    eng.run_local({"op": "cleanup_temp", "dir": os.path.dirname(r2["isolated_path"])})
    print("[PASS] privacy-protection works (hash, isolate, secure_delete, cleanup).")


def test_media():
    from engines.media_library import MediaLibraryEngine
    db = tempfile.NamedTemporaryFile(delete=False, suffix=".db").name
    eng = MediaLibraryEngine(db_path=db)
    f = tempfile.NamedTemporaryFile(delete=False, suffix=".jpg")
    f.write(b"fake-image-bytes")
    f.close()
    r1 = eng.run_local({"op": "register", "path": f.name, "kind": "image", "meta": "test"})
    assert r1["size_bytes"] > 0
    r2 = eng.run_local({"op": "list", "kind": "image"})
    assert r2["count"] == 1
    r3 = eng.run_local({"op": "search", "query": "test"})
    assert r3["count"] >= 1
    r4 = eng.run_local({"op": "delete", "path": f.name})
    assert r4["deleted"] is True
    os.unlink(db)
    os.unlink(f.name)
    print("[PASS] media-library works (register, list, search, delete).")


if __name__ == "__main__":
    test_privacy()
    test_media()
    print("[PASS] ALL: privacy + media-library tests passed.")
