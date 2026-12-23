"""Project request and response schemas."""

from typing import Literal
from datetime import datetime

from pydantic import BaseModel, Field


class Studio(BaseModel):
    style: Literal["电影感", "治愈", "轻快", "纪实"] = "电影感"
    duration: Literal[30, 60, 90] = 30
    ratio: Literal["16:9", "9:16", "1:1"] = "16:9"
    order: list[str] = Field(default_factory=list, max_length=5000)
    narration: str = Field("", max_length=20000)
    caption: str = Field("", max_length=20000)


class ProjectCreate(BaseModel):
    model_config = {"str_strip_whitespace": True}
    title: str = Field(min_length=1, max_length=160)
    intent: str = Field(default="", max_length=4000)


class ProjectSave(ProjectCreate):
    studio: Studio


class ProjectRead(BaseModel):
    studio: Studio
    id: str
    title: str
    intent: str
    created_at: datetime

    model_config = {"from_attributes": True}
