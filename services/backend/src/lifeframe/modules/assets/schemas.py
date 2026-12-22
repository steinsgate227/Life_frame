"""Asset response schema."""

from datetime import datetime

from pydantic import BaseModel


class AssetRead(BaseModel):
    id: str
    project_id: str
    original_name: str
    media_type: str
    content_type: str
    size_bytes: int
    created_at: datetime

    model_config = {"from_attributes": True}
