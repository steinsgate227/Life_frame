from alembic import context

from lifeframe.db.session import Base, engine
from lifeframe.modules.projects.models import Project
from lifeframe.modules.assets.models import Asset

with engine.connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
