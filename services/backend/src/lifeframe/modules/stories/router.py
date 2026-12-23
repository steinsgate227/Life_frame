"""Draft copy and render a saved project."""
import subprocess
from tempfile import TemporaryDirectory
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from starlette.background import BackgroundTask

from lifeframe.db.session import get_db
from lifeframe.media.render import render
from lifeframe.modules.assets.router import list_assets
from lifeframe.modules.projects.router import get_project
from lifeframe.modules.projects.schemas import Studio

router = APIRouter(prefix="/projects/{project_id}", tags=["studio"])


@router.post("/draft")
def draft(project_id: str, db: Session = Depends(get_db)):
    project = get_project(project_id, db)
    studio = Studio.model_validate(project.studio)
    assets = list_assets(project_id, db)
    if not assets or not project.intent.strip():
        raise HTTPException(422, "请添加素材并写下想记录的经历")
    opening, closing = {
        "电影感": ("如果这一天是一部电影，我想从这里讲起。", "画面停在这里，故事还在继续。"),
        "纪实": ("这段记录，取自《" + project.title + "》。", "这就是我想留下的现场。"),
        "治愈": ("慢一点，再看一次那天的光。", "以后累了，就回来看看这一刻。"),
        "轻快": ("快看，今天的快乐在这里！", "下次见，记得也带上相机！"),
    }[studio.style]
    note = project.intent.strip()
    videos = sum(a.media_type == "video" for a in assets)
    summary = "、".join(f"{n}{unit}" for n, unit in
                       [(len(assets)-videos, "张照片"), (videos, "段视频")] if n)
    studio.narration = f"{opening}\n\n{note}\n\n{closing}"
    studio.caption = f"{project.title}｜{note}\n\n用{summary}留住这一天。 #生活记录 #{studio.style}"
    project.studio = studio.model_dump()
    db.commit()
    return studio


@router.post("/export")
def export(project_id: str, db: Session = Depends(get_db)):
    studio = Studio.model_validate(get_project(project_id, db).studio)
    assets = {a.id: a for a in list_assets(project_id, db)}
    if not 1 <= len(assets) <= 20:
        raise HTTPException(422, "单次导出支持 1 至 20 份素材")
    clips = [assets.pop(i) for i in studio.order if i in assets] + list(assets.values())
    db.commit()
    temp = TemporaryDirectory()
    path = Path(temp.name) / "lifeframe.mp4"
    try:
        render(clips, studio, path)
        return FileResponse(path, filename=path.name, background=BackgroundTask(temp.cleanup))
    except (OSError, subprocess.SubprocessError):
        temp.cleanup()
        raise HTTPException(422, "导出超时或素材无法解码，请减少素材或更换视频")
