"""Project request and response schemas."""

from datetime import datetime

from pydantic import BaseModel, Field


class ProjectCreate(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    intent: str = Field(default="", max_length=4000)


class ProjectRead(BaseModel):
    id: str
    title: str
    intent: str
    created_at: datetime

    model_config = {"from_attributes": True}
