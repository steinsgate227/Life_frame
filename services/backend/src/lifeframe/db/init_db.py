"""Create development database tables. Production uses Alembic migrations."""

from lifeframe.db.session import Base, engine
from lifeframe.modules.assets import models as _asset_models  # noqa: F401
from lifeframe.modules.projects import models as _project_models  # noqa: F401


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
