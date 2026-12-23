# Life Frame

Life Frame 是面向生活影像的创作工作台，也是第二十届全国大学生软件创新大赛「AI + 影像」方向的参赛项目。用户可以把旅行、校园活动和朋友聚会的照片与视频整理成分镜，配上自己的讲述，导出短片和发布文案。

**当前版本支持本地单用户创作。** 文案由风格模板和用户原文生成，视频由 FFmpeg 按分镜顺序合成。多模态理解、智能选镜和对话式修改尚在规划中。

[快速开始](#快速开始) · [系统设计](#系统设计) · [目录与职责](#目录与职责) · [接口联调](#接口联调) · [团队协作](#团队协作) · [开发计划](#开发计划)

## 快速开始

### 首次安装

当前一键启动脚本面向 Windows 和 PowerShell。请准备 Git、Python 3.14、Node.js 24、pnpm 11.25.0，以及使用 WSL 2 后端的 Docker Desktop。克隆仓库后，在仓库根目录执行以下命令。

~~~powershell
py -3.14 -m venv life-frame
.\life-frame\Scripts\python.exe -m pip install -r requirements.lock.txt
pnpm install --frozen-lockfile
pnpm dev
~~~

启动脚本按相对路径查找名为 `life-frame` 的虚拟环境。默认配置无需创建 `.env`。首次启动会拉取 PostgreSQL 镜像，等待数据库就绪后执行 Alembic 迁移，再启动 API 和 Web 服务。FFmpeg 由 `imageio-ffmpeg` 提供，基础流程无需启动 Redis。

### 日常开发

| 任务 | 操作 |
| --- | --- |
| 启动整个项目 | 在 IDE 运行 [run.py](run.py) 或执行 `pnpm dev` |
| 仅启动后端 | 先打开 Docker Desktop，再执行 `.\start-api.ps1` |
| 仅启动前端 | `pnpm run dev:web`，业务操作需要后端在线 |
| 查看服务 | [创作工作台](http://localhost:5173) · [交互式接口文档](http://127.0.0.1:8000/docs) · [进程健康检查](http://127.0.0.1:8000/health) |
| 停止开发服务 | 在启动终端按 Ctrl+C，复用的已有进程继续运行 |
| 停止数据库并保留数据卷 | `docker compose -f infra/compose.yaml stop postgres` |

### 体验完整流程

1. 导入一张照片和一段短视频。首次导入会替换示例素材并创建项目。
2. 修改标题，填写想记录的经历，选择叙事风格、画幅和目标时长。
3. 拖动分镜调整顺序，生成并编辑旁白和发布文案，点击保存。
4. 刷新页面或切换项目，确认素材顺序和文案已经恢复。
5. 分别下载文案和 MP4，检查画幅、时长及镜头顺序。

| 功能 | 当前限制 |
| --- | --- |
| 素材上传 | JPEG、PNG、WebP、MP4、MOV、WebM，默认每个文件最多 512 MiB |
| 文案 | 支持电影感、治愈、轻快和纪实四种风格。重新生成会替换两份文案 |
| 分镜 | 一次导出使用 1 至 20 份素材，均分 30、60 或 90 秒。长视频从开头截取，短视频以末帧补足 |
| 成片 | 16:9、9:16 或 1:1，无声 MP4，画面等比缩放并补黑边。文案单独下载，未合成字幕 |
| 渲染 | 同步请求，超时上限 180 秒。导出失败时可先减少素材数量或检查编码格式 |

## 系统设计

前端使用 React、TypeScript 和 Vite。后端采用 Python 模块化单体，FastAPI 提供 HTTP 接口，Pydantic 校验请求，SQLAlchemy 和 psycopg 访问 PostgreSQL 17。

~~~mermaid
flowchart LR
    Web[React 工作台] -->|/api| API[FastAPI]
    API --> Projects[项目管理]
    API --> Assets[素材管理]
    API --> Stories[草稿与导出]
    Projects --> DB[(PostgreSQL)]
    Assets --> DB
    Assets --> Files[(本地素材文件)]
    Stories --> DB
    Stories --> Render[FFmpeg]
    Files --> Render
    Render -->|MP4| Web
~~~

项目的 `studio` 字段记录风格、时长、画幅、素材顺序、旁白和发布文案。素材表记录项目归属、文件类型、大小和存储键。备份或迁移项目时需要同时保留数据库和原文件。删除素材会删除存储目录中的对应副本。

### 环境配置

配置由 [config.py](services/backend/src/lifeframe/core/config.py) 读取。需要覆盖默认值时，参考 [.env.example](.env.example) 在仓库根目录创建 `.env`，仅填写需要修改的变量。

| 变量 | 用途 |
| --- | --- |
| `DATABASE_URL` | 指定已有 PostgreSQL 数据库。设置后启动脚本跳过本地 Compose，并对指定库执行迁移 |
| `POSTGRES_PASSWORD` | Compose 首次初始化数据库时使用。自定义密码需同步调整连接串 |
| `STORAGE_ROOT` | 原文件存储目录，默认相对仓库根目录为 `data/uploads` |
| `MAX_UPLOAD_SIZE_MB` | 单文件上传上限，默认 512 |

开发实例尚无用户身份校验和项目权限隔离。团队成员各自使用独立开发库和素材目录，联调使用有权共享的样片。默认数据库凭据仅用于本地开发。

## 目录与职责

下表以目录树标注代码归属。标为“预留”的目录尚未承担运行时功能。省略包标记、占位文件、依赖目录和构建产物。

~~~text
.
├── run.py                         # 一键启动、复用已有服务、打开工作台
├── start-api.ps1                  # 独立启动数据库、迁移与 API
├── start-web.ps1                  # 独立启动或构建 Web
├── apps/web/
│   ├── index.html                 # 页面入口
│   ├── public/demo/               # 工作台示例图片
│   ├── src/
│   │   ├── main.tsx               # 挂载 React 应用
│   │   ├── app/
│   │   │   ├── App.tsx            # 项目切换、导入、预览、分镜及文案交互
│   │   │   ├── api.ts             # 请求封装与前端数据类型
│   │   │   └── studio.css         # 工作台布局、主题和响应式样式
│   │   ├── features/              # 预留，按业务拆分前端功能
│   │   ├── pages/                 # 预留，页面组合
│   │   └── shared/                # 预留，通用组件、样式和工具
│   ├── vite.config.ts             # 将开发环境 /api 请求转发到后端
│   ├── tsconfig.json              # TypeScript 编译配置
│   └── package.json               # Web 依赖与开发脚本
├── services/backend/
│   ├── src/lifeframe/
│   │   ├── main.py                # FastAPI 装配、路由注册、健康检查
│   │   ├── core/config.py         # 读取环境变量和本地配置
│   │   ├── db/session.py          # 数据库引擎、会话和 ORM 基类
│   │   ├── modules/
│   │   │   ├── projects/          # 项目创建、查询、工作台状态保存
│   │   │   ├── assets/            # 素材校验、写入、读取和删除
│   │   │   ├── stories/router.py  # 模板文案生成、调用渲染并返回成片
│   │   │   ├── analysis/          # 预留，关键帧与素材理解
│   │   │   ├── editing/           # 预留，剪辑指令与版本管理
│   │   │   ├── exports/           # 预留，独立导出流程
│   │   │   ├── jobs/              # 预留，后台任务与状态管理
│   │   │   ├── search/            # 预留，语义检索
│   │   │   └── auth/              # 预留，身份与权限
│   │   ├── media/render.py        # FFmpeg 裁切、补帧、缩放与拼接
│   │   ├── integrations/          # 预留，模型和对象存储适配
│   │   └── worker.py              # Celery 入口，尚未注册业务任务
│   ├── migrations/                # Alembic 环境、模板及 versions/ 迁移记录
│   ├── tests/                     # 后端单元测试、集成测试和样例目录
│   ├── pyproject.toml             # Python 包元数据与版本范围
│   └── requirements.txt           # 引用仓库根目录依赖清单
├── infra/compose.yaml             # PostgreSQL、Redis 及持久化卷定义
├── contracts/                     # OpenAPI 快照与预留的时间轴样例
├── packages/
│   ├── api-client/                # 预留，共享接口客户端
│   └── editor-core/               # 预留，编辑命令、历史记录和工程校验
├── tests/e2e/                     # 预留，跨服务端到端测试
├── .github/workflows/             # 预留，持续集成
├── docs/                          # 预留，当前项目说明统一在 README 维护
├── scripts/                       # 预留，开发辅助工具
├── .env.example                   # 环境变量示例
├── .gitignore                     # 排除本地环境、上传文件和缓存
├── alembic.ini                    # 迁移路径和模块查找配置
├── requirements.txt               # Python 直接依赖
├── requirements.lock.txt          # Windows Python 3.14 环境版本快照
├── package.json                   # 根目录命令与 pnpm 版本
├── pnpm-workspace.yaml            # 前端工作区范围
└── pnpm-lock.yaml                 # 前端依赖锁定文件
~~~

## 接口联调

业务接口统一使用 `/api/v1/projects` 前缀。下表中的 `{id}` 表示项目 ID。运行时接口定义见 [OpenAPI](http://127.0.0.1:8000/openapi.json)，仓库中的静态快照尚未覆盖所有业务路由。

| 方法 | 相对路径 | 用途 |
| --- | --- | --- |
| POST / GET | 前缀本身 | 创建项目或获取项目列表 |
| GET / PUT | `/{id}` | 读取项目或保存标题、想法和完整工作台状态 |
| POST / GET | `/{id}/assets` | 上传单个文件或读取素材列表，上传字段为 `file` |
| GET | `/{id}/assets/{asset_id}/content` | 读取原文件，支持分段请求 |
| DELETE | `/{id}/assets/{asset_id}` | 移除素材及对应文件 |
| POST | `/{id}/draft` | 根据已保存的想法、风格和素材数量生成并保存文案 |
| POST | `/{id}/export` | 根据已保存的分镜和参数返回 MP4 文件 |

保存项目时，`studio.order` 必须包含当前项目全部素材 ID，每个 ID 只出现一次。收到 `409` 时重新读取素材列表并核对顺序。生成草稿和导出前先保存修改，避免使用旧版本数据。

## 团队协作

### 从任务到合并

1. **认领任务**。在 Issue 中写明用户场景、输入输出、验收条件和影响模块。涉及接口时，前后端先约定请求示例、响应字段和错误处理。
2. **创建分支**。从最新 `main` 创建短期分支，例如 `feat/asset-keyframes`、`fix/export-duration` 或 `docs/setup`。每个分支聚焦一个可独立评审的改动。
3. **实现与提交**。按业务模块组织代码，提交信息采用 `类型(范围): 简述`，例如 `feat(assets): 保存视频关键帧`。依赖变更同步更新对应锁文件，目录或启动方式变更同步更新本 README。
4. **提交 PR**。说明改动目的、涉及模块、复现步骤、验证结果和已知限制。界面改动附截图，接口改动附请求响应样例，数据库改动说明迁移和回退方式。
5. **交叉评审**。由熟悉对应模块的成员检查。跨前后端改动重点核对字段兼容性，媒体改动重点核对时长、画幅、失败处理和临时文件清理。

### 修改接口和数据库

在 `projects/` 和 `assets/` 下，`router.py` 处理 HTTP 请求，`schemas.py` 定义输入输出，`models.py` 定义持久化字段。新增接口后在 `main.py` 注册路由，并同步检查前端 `api.ts` 和调用页面。

变更 ORM 模型后，从仓库根目录生成迁移，检查生成的 SQL 操作，再在独立开发库应用。新模型需要由迁移环境加载。已被其他成员应用的迁移通过新增版本修正。

~~~powershell
.\life-frame\Scripts\python.exe -m alembic revision --autogenerate -m "describe_change"
.\life-frame\Scripts\python.exe -m alembic upgrade head
~~~

### 提交前检查

~~~powershell
pnpm run build
.\life-frame\Scripts\python.exe -m pip check
git diff --cached --check
git status --short
~~~

- 根据改动运行相关测试。当前测试目录和 CI 工作流仍为预留，PR 中请记录实际验证过的流程和未覆盖情况。
- 修改工作台或渲染逻辑时，至少用一张图片和一段视频走完上面的体验流程，核对重新打开后的状态和导出结果。
- 检查暂存文件，排除密钥、个人配置、虚拟环境、私人素材、数据库备份和生成的视频。

## 开发计划

| 优先方向 | 可验收的结果 |
| --- | --- |
| 素材理解 | 能从长视频定位关键片段，展示时间范围、代表帧和内容描述，供用户核对 |
| 智能创作 | 同一批素材可按不同创作意图生成可编辑的选镜、顺序和文案 |
| 局部修改 | 用户可以替换单个镜头、调整时长、撤销修改，保留其他编辑结果 |
| 音视频增强 | 支持原声、配乐、字幕与旁白，预览和导出使用一致的时间轴 |
| 平台服务 | 增加账号隔离、素材授权、任务进度、失败重试、对象存储和云端部署 |

## 示例素材

工作台示例图片保存在 `apps/web/public/demo/`，来自 Unsplash。以下按本地文件名列出原图链接。

- [0.jpg](https://images.unsplash.com/photo-1473116763249-2faaef81ccda)
- [2.jpg](https://images.unsplash.com/photo-1500375592092-40eb2168fd21)
- [3.jpg](https://images.unsplash.com/photo-1470252649378-9c29740c9fa8)
- [4.jpg](https://images.unsplash.com/photo-1507525428034-b723cf961d3e)
- [5.jpg](https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05)
- [6.jpg](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b)
- [7.jpg](https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1)
