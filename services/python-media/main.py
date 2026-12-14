"""Galaxy media worker: validated upload endpoint; storage is local until S3 is configured."""
import os
import uuid
from pathlib import Path
from fastapi import FastAPI, File, Header, HTTPException, UploadFile

app = FastAPI(title="Galaxy Media Worker", version="0.2.0")
MEDIA_DIR = Path(os.getenv("MEDIA_DIR", "./data/media"))
MAX_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", str(15 * 1024 * 1024)))
ALLOWED = {"image/jpeg", "image/png", "image/webp", "image/gif", "audio/mpeg", "audio/ogg", "audio/mp4", "video/mp4", "application/pdf"}

@app.get("/health")
def health():
    return {"ok": True, "service": "galaxy-python-media", "version": "0.2.0", "storage": "local"}

@app.post("/media/upload")
async def upload_media(file: UploadFile = File(...), x_galaxy_internal_key: str | None = Header(default=None)):
    expected = os.getenv("GALAXY_INTERNAL_KEY")
    if expected and x_galaxy_internal_key != expected:
        raise HTTPException(status_code=401, detail="Unauthorized")
    if file.content_type not in ALLOWED:
        raise HTTPException(status_code=415, detail="Unsupported media type")
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    suffix = Path(file.filename or "upload").suffix[:12]
    name = f"{uuid.uuid4().hex}{suffix}"
    target = MEDIA_DIR / name
    size = 0
    try:
        with target.open("wb") as out:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_BYTES:
                    raise HTTPException(status_code=413, detail="File too large")
                out.write(chunk)
    except Exception:
        target.unlink(missing_ok=True)
        raise
    finally:
        await file.close()
    return {"ok": True, "id": name, "size": size, "contentType": file.content_type, "storage": "local", "note": "Configure object storage before public production use"}
