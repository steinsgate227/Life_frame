"""后台任务进程入口；需 Redis 就绪后启动，目前尚未注册业务任务。"""
import os
from celery import Celery

# 环境变量由启动环境提供；此处不自动加载 .env 文件。
app = Celery("lifeframe", broker=os.getenv("REDIS_URL", "redis://localhost:6379/0"))
