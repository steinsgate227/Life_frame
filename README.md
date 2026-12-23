# Life Frame 生活影像创作平台

第二十届全国大学生软件创新大赛「AI + 影像」方向参赛项目，基于 React 和 FastAPI 构建。

- 导入照片和视频，预览素材、调整分镜顺序，保存并重新打开项目。
- 根据创作想法和叙事风格生成旁白与发布文案，支持编辑和下载。
- 选择画幅和时长，按分镜顺序合成无声 MP4。

> 当前版本使用本地模板生成文案，AI 素材理解与智能剪辑仍在开发计划中。

## 项目结构

~~~text
apps/web/            # 前端创作工作台
services/backend/    # 后端接口、业务逻辑与数据库迁移
infra/compose.yaml   # 本地数据库服务配置
run.py               # 项目启动入口
~~~

## 环境与依赖

| 模块 | 环境与主要依赖 |
| --- | --- |
| 前端 | Node.js 24、pnpm 11.25.0、React、TypeScript、Vite |
| 后端 | Python 3.14、FastAPI、SQLAlchemy、Alembic、FFmpeg |
| 数据库 | PostgreSQL 17，通过 Docker Desktop 运行 |

## 项目下载与运行

以下命令适用于 Windows PowerShell。请先安装 Git、Python、Node.js、pnpm 和 Docker Desktop。

**1. 获取代码**

~~~powershell
git clone https://github.com/steinsgate227/Life_frame.git
cd Life_frame
~~~

**2. 安装依赖**

~~~powershell
py -3.14 -m venv life-frame
.\life-frame\Scripts\python.exe -m pip install -r requirements.lock.txt
pnpm install --frozen-lockfile
~~~

**3. 启动项目**

~~~powershell
pnpm dev
~~~

也可以在 IDE 中直接运行 [run.py](run.py)。默认配置下，启动脚本会按需启动 PostgreSQL、执行数据库迁移、启动前后端并打开浏览器。

[创作工作台](http://localhost:5173) · [后端接口文档](http://127.0.0.1:8000/docs)

## 开发说明

- 单独启动前端用 `pnpm run dev:web`，单独启动后端用 `.\start-api.ps1`。
- 构建前端用 `pnpm run build`。
- 自定义配置可参考 [.env.example](.env.example)。请勿提交 `.env` 和个人素材。
- 从 `main` 创建功能分支，完成后提交 PR，说明改动和验证结果。

示例图片来自 Unsplash，原图见 [0.jpg](https://images.unsplash.com/photo-1473116763249-2faaef81ccda) · [2.jpg](https://images.unsplash.com/photo-1500375592092-40eb2168fd21) · [3.jpg](https://images.unsplash.com/photo-1470252649378-9c29740c9fa8) · [4.jpg](https://images.unsplash.com/photo-1507525428034-b723cf961d3e) · [5.jpg](https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05) · [6.jpg](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b) · [7.jpg](https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1)。
