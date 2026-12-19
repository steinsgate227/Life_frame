"""HTTP 应用装配入口。业务接口后续通过各模块 router 注册。"""
from fastapi import FastAPI

app = FastAPI(title="Life Frame API", version="0.1.0")

@app.get("/health")
def health():
    """仅表示 API 进程可响应，不检查数据库、队列或存储。"""
    return {"status": "ok"}
