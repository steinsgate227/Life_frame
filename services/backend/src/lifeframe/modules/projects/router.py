"""Project CRUD endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from lifeframe.modules.assets.models import Asset
from lifeframe.modules.projects.schemas import ProjectSave
from sqlalchemy.orm import Session

from lifeframe.db.session import get_db
from lifeframe.modules.projects.models import Project
from lifeframe.modules.projects.schemas import ProjectCreate, ProjectRead

router = APIRouter(prefix="/projects", tags=["projects"])


@router.post("", response_model=ProjectRead, status_code=201)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)):
    project = Project(title=payload.title, intent=payload.intent)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("", response_model=list[ProjectRead])
def list_projects(db: Session = Depends(get_db)):
    return db.scalars(select(Project).order_by(Project.created_at.desc())).all()


@router.get("/{project_id}", response_model=ProjectRead)
def get_project(project_id: str, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/{project_id}", response_model=ProjectRead)
def save_project(project_id: str, payload: ProjectSave, db: Session = Depends(get_db)):
    project = get_project(project_id, db)
    ids = set(db.scalars(select(Asset.id).where(Asset.project_id == project_id)))
    order = payload.studio.order
    if len(order) != len(ids) or set(order) != ids:
        raise HTTPException(409, "素材列表已变化，请重新打开项目")
    project.title = payload.title
    project.intent = payload.intent
    project.studio = payload.studio.model_dump()
    db.commit()
    return project
