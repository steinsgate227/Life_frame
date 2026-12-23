"""Media upload and listing endpoints."""

from fastapi.responses import FileResponse
from PIL import Image
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from lifeframe.core.config import settings
from lifeframe.db.session import get_db
from lifeframe.modules.assets.models import Asset
from lifeframe.modules.assets.schemas import AssetRead
from lifeframe.modules.projects.models import Project

router = APIRouter(prefix="/projects/{project_id}/assets", tags=["assets"])
ALLOWED_TYPES = {"image/jpeg": "image", "image/png": "image", "image/webp": "image", "video/mp4": "video", "video/quicktime": "video", "video/webm": "video"}


@router.post("", response_model=AssetRead, status_code=201)
def upload_asset(project_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    if db.get(Project, project_id) is None:
        raise HTTPException(status_code=404, detail="Project not found")
    content_type = file.content_type or "application/octet-stream"
    media_type = ALLOWED_TYPES.get(content_type)
    if media_type is None:
        raise HTTPException(status_code=415, detail="Supported formats: JPEG, PNG, WebP, MP4, MOV, WebM")

    asset_id = str(uuid4())
    suffix = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp",
              "video/mp4": ".mp4", "video/quicktime": ".mov", "video/webm": ".webm"}[content_type]
    if not file.size or file.size > settings.max_upload_size_mb * 1024 * 1024:
        raise HTTPException(413, "文件为空或超过上传限制")
    if media_type == "image":
        try:
            with Image.open(file.file) as image:
                if Image.MIME.get(image.format) != content_type:
                    raise HTTPException(415, "图片格式不匹配")
                image.verify()
        except (OSError, SyntaxError, ValueError, Image.DecompressionBombError):
            raise HTTPException(415, "无法识别图片")
    else:
        header = file.file.read(16)
        if not (header.startswith(b"\x1a\x45\xdf\xa3") if suffix == ".webm"
                else header[4:8] in (b"ftyp", b"moov", b"mdat", b"wide")):
            raise HTTPException(415, "无法识别视频容器")
    file.file.seek(0)
    storage_key = f"{project_id}/{asset_id}{suffix}"
    destination = settings.storage_root / storage_key
    destination.parent.mkdir(parents=True, exist_ok=True)
    size = 0
    try:
        with destination.open("wb") as output:
            while chunk := file.file.read(1024 * 1024):
                size += len(chunk)
                if size > settings.max_upload_size_mb * 1024 * 1024:
                    raise HTTPException(status_code=413, detail="File exceeds upload size limit")
                output.write(chunk)
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    finally:
        file.file.close()

    asset = Asset(id=asset_id, project_id=project_id, original_name=(file.filename or "upload")[:255], media_type=media_type, content_type=content_type, size_bytes=size, storage_key=storage_key)
    db.add(asset)
    try:
        db.commit()
    except Exception:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise
    return asset


@router.get("", response_model=list[AssetRead])
def list_assets(project_id: str, db: Session = Depends(get_db)):
    if db.get(Project, project_id) is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return db.scalars(select(Asset).where(Asset.project_id == project_id).order_by(Asset.created_at)).all()


def find_asset(project_id: str, asset_id: str, db: Session) -> Asset:
    asset = db.get(Asset, asset_id)
    if not asset or asset.project_id != project_id:
        raise HTTPException(404, "未找到素材")
    return asset


@router.get("/{asset_id}/content")
def content(project_id: str, asset_id: str, db: Session = Depends(get_db)):
    asset = find_asset(project_id, asset_id, db)
    path = settings.storage_root / asset.storage_key
    if not path.is_file():
        raise HTTPException(404, "原文件不存在")
    return FileResponse(path, media_type=asset.content_type,
                        headers={"X-Content-Type-Options": "nosniff"})


@router.delete("/{asset_id}", status_code=204)
def remove_asset(project_id: str, asset_id: str, db: Session = Depends(get_db)):
    asset = find_asset(project_id, asset_id, db)
    project = db.get(Project, project_id)
    order = [i for i in project.studio.get("order", []) if i != asset_id]
    project.studio = {**project.studio, "order": order}
    db.delete(asset)
    db.commit()
    (settings.storage_root / asset.storage_key).unlink(missing_ok=True)
