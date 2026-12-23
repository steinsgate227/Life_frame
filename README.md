# Life Frame

面向生活影像记录的 AI 创作平台。先做 Web，后续扩展 PC 与移动端。本地单用户版支持项目保存、素材管理、模板文案和无声 MP4 导出。项目说明统一维护在本 README，代码中的必要注释保留。

## 阅读导航

- [环境与启动](#环境与启动)
- [项目需求与架构](#项目需求与架构)
- [架构图](#架构图)
- [项目目录与职责](#项目目录与职责)
- [多人协作规则](#多人协作规则)

## 环境与启动

项目根目录为 E:\life-frame。Python 使用原有 venv，解释器位于 E:\life-frame\life-frame\Scripts\python.exe，版本为 Python 3.14。

在 PyCharm 中打开根目录的 run.py，右键选择运行。也可以在项目根目录执行 pnpm dev。两种方式都会复用已经运行的服务，按需启动 Docker Desktop、本地 PostgreSQL、数据库迁移、FastAPI 和 Vite，随后自动打开 [创作工作台](http://localhost:5173)。[接口文档](http://127.0.0.1:8000/docs) 可单独访问。

首次配置需安装 Docker Desktop、Node.js 和 pnpm，建立上面所述的虚拟环境，执行 .\life-frame\Scripts\python.exe -m pip install -r requirements.lock.txt 和 pnpm install。单独开发前端用 pnpm run dev:web，单独启动后端用 .\start-api.ps1。按 Ctrl+C 停止本次启动的前后端。已运行的服务和数据库继续保留。

默认使用本机 Compose 开发配置。指定 DATABASE_URL 后请自行确保对应数据库已启动，启动脚本会在该库执行迁移。项目数据保存在 PostgreSQL 卷中，原文件默认在 data/uploads，备份时两者都要保留。当前无账号隔离，仅供本机使用。FFmpeg 随 imageio-ffmpeg 安装，基础版无需 Redis。

requirements.txt 是依赖输入；requirements.lock.txt 记录本次成功安装的版本快照。当前项目选用 venv，暂不创建 uv.lock。

## 项目需求与架构

版本：0.2  
日期：2026年12月9日  
阶段：本地单用户基础版<br>
项目位置：E:\life-frame

### 项目定位与目标

面向第二十届全国大学生软件创新大赛 AI＋影像方向，构建围绕生活影像记录的 AI 创作平台。用户导入照片、视频和个人讲述，系统帮助理解素材、组织故事、编辑表达，最终输出可回顾和分享的影像作品。

先开发 Web 端，随后扩展 PC 与移动端。平台支持多类生活场景，第一版以朋友出游或校园活动回顾验证完整流程。Life Frame 为工程暂名，产品中文名后续确定。

产品核心价值是降低素材整理和叙事组织负担，同时保留用户的表达意图及对作品的控制权。

### 用户与使用场景

主要用户为积累了生活照片和视频、希望制作回忆短片但缺少剪辑经验的大学生。

典型输入：20段视频、10张照片，以及一句“做一分钟露营回忆，突出朋友互动，结尾保留围坐聊天的声音”。上述数量是首轮验证样本目标，并非最终上传限制。

用户流程：创建项目 → 导入素材 → 查看分析 → 补充创作意图 → 确认故事与分镜 → 编辑预览 → 导出作品。

第一版由单个用户编辑项目。多人实时协作、商业素材市场与公开内容社区不进入当前范围。

### 功能需求

| 模块 | 第一版需求 | 验收方式 |
|---|---|---|
| 用户与权限 | 登录、项目私有、素材访问控制 | 其他用户无法读取项目和媒体文件 |
| 素材管理 | 上传、预览、元数据、处理状态、删除 | 支持约定的图片和视频样本；失败有明确提示 |
| 素材理解 | 镜头切分、关键帧、画面描述、语音转写 | 结果对应原素材及时间范围，可查看和纠正 |
| 语义检索 | 按自然语言查找片段 | 搜索结果能够播放对应片段并加入项目 |
| 创作意图 | 主题、讲述、时长、画幅、必留内容 | 用户可以修改意图，保留原有工程版本 |
| 故事规划 | 故事段落、分镜、候选片段及出处 | 用户可改顺序、替换镜头；无素材时说明缺口 |
| 基础剪辑 | 添加、删除、移动、裁剪、照片时长 | 操作正确改变时间轴，支持撤销与重做 |
| 字幕与声音 | 字幕编辑、原声音量、单条配乐 | 预览与导出内容一致，配乐来源可记录 |
| AI 编辑 | 将明确指令转换为编辑操作 | 应用前展示修改范围，应用后可撤销 |
| 预览与导出 | 低清预览、后台渲染、下载 | 导出绑定固定版本，编辑不影响已提交任务 |
| 自动保存与版本 | 草稿保存、冲突检测、关键版本恢复 | 旧页面不能直接覆盖新修订 |

自然语言编辑首先覆盖删除镜头、调整时长、替换字幕、修改音量等明确操作。“更感动”等主观要求先形成可确认的修改建议。

后续扩展包括人物跨素材识别、生成式补镜头、多轨特效、自动配乐、多人协作、移动拍摄、PC 本地处理和离线同步。

### 页面与交互框架

项目首页展示最近项目、任务状态和创建入口。素材库提供上传、筛选、检索和片段详情。创作工作台连接故事和剪辑。作品详情页负责成片播放、导出记录与继续编辑。

工作台左侧为素材和故事段落，中间为视频预览，右侧为片段属性和 AI 建议，底部为简化时间轴。分镜卡片与时间轴编辑同一份工程。

移动浏览器第一版优先保障素材上传和基本查看，完整编辑体验以桌面浏览器为主。具体浏览器、文件格式、大小和时长上限在技术验证后形成支持清单。

### 系统架构

采用单仓库、模块化后端和独立后台任务进程。API 与 Worker 共享 Python 业务模块，通过不同入口启动，避免过早拆分微服务。

数据库保存业务状态及结果；Redis 承担队列和短期数据。长任务不阻塞 HTTP 请求。第一版通过轮询查询任务进度，后续按需要增加事件推送。

素材分析流程：上传确认 → 校验媒体 → 提取元数据与代理文件 → 切分与转写 → 画面理解 → 建立片段索引。可独立完成的步骤并行执行，各阶段记录状态。

创作流程：意图结构化 → 在授权范围检索候选片段 → 生成故事与分镜 → 校验引用和时间范围 → 用户确认 → 形成工程版本。

导出流程：固化工程版本 → 收集素材 → 后台渲染 → 校验文件 → 写入导出记录。任务重试使用幂等键，避免重复写入和重复扣用外部服务额度。

### 技术栈

| 层次 | 初选技术 | 说明 |
|---|---|---|
| Web | React、TypeScript、Vite | 页面与编辑器交互 |
| 样式 | Tailwind CSS | 组件库按原型需求再定 |
| 服务端数据 | TanStack Query | 请求缓存、更新与任务轮询 |
| 编辑器界面状态 | Zustand | 选中项、缩放、临时交互状态 |
| 后端 | Python、FastAPI、Pydantic | API、校验与 AI 编排 |
| 数据访问 | SQLAlchemy、Alembic | 数据模型、事务与迁移 |
| 主数据库 | PostgreSQL | 业务关系与 JSONB 工程快照 |
| 向量检索 | pgvector | 片段级语义检索 |
| 异步任务 | Celery、Redis | 转码、分析与渲染 |
| 媒体处理 | FFmpeg、ffprobe | 转码、音频、关键帧和合成 |
| 文件存储 | S3 兼容对象存储 | 本地开发可使用兼容实现 |
| AI | 多模态、转写、嵌入及文本规划适配层 | 供应商通过实际样本测试确定 |
| 工具链 | pnpm workspace、venv、pip、Docker Compose | 依赖管理与本地服务 |
| 验证 | pytest、Vitest、Playwright | 核心规则、集成与端到端流程 |

Python 环境使用内置 venv，依赖使用 pip 与 requirements 文件管理。pnpm 管理 JavaScript 与 TypeScript 包。依赖版本在初始化时验证兼容性并锁定。

时间轴 UI、即时预览方案、镜头切分工具、具体模型及对象存储服务商仍需技术验证。编辑时用代理素材查看镜头，完整音画和转场由后台预览验证，最终服务端统一渲染。

### 数据库与文件设计

| 实体 | 职责 |
|---|---|
| users | 用户身份与基本信息 |
| assets | 素材所有者、存储键、媒体参数、处理状态 |
| asset_segments | 原素材中的起止时间与描述 |
| analysis_runs | 分析输入、模型版本、状态及原始结果 |
| segment_embeddings | 片段向量、嵌入模型标识 |
| projects | 创作意图、画幅、目标时长、当前修订号 |
| project_assets | 项目引用的素材 |
| project_versions | 故事结构、剪辑工程快照和版本关系 |
| jobs | 任务状态、阶段进度、重试与错误 |
| exports | 绑定版本、导出参数、成片存储键 |

关联和高频筛选字段使用关系表，灵活分析结果和工程内容使用 JSONB。视频、照片、缩略图和代理文件放对象存储，数据库仅保存存储键与元数据。

素材与剪辑分离，AI 原始分析与用户修正分离。删除素材前检查项目引用；具体保留和清理规则在实现素材删除时确定。

剪辑工程包含 schema_version、轨道、片段、素材引用、字幕和音量。时间统一使用整数微秒，明确区分源素材时间和工程时间。每个编辑片段拥有独立 ID。工程格式版本与项目修订版本分别管理。

语义向量以片段为单位，记录模型与维度。更换模型后分开维护索引，不能混用不同向量空间。检索必须先约束用户和项目可访问范围。

### 工程质量与素材权益

私有媒体通过短期授权地址访问。上传校验格式、大小和媒体实际内容。Worker 使用参数列表调用媒体工具，设置超时与资源限制。模型返回内容作为不可信输入校验，不能直接执行任意命令。

项目修订采用乐观并发控制，版本冲突时提示重新加载或另存版本。任务状态持久化，故障后能识别失败阶段。日志记录任务 ID、模型调用耗时与成本，避免写入密钥和完整私人素材内容。

用户确认素材使用权，分享由用户主动发起。记录配乐来源，对生成或明显改编内容提供说明。使用云端模型前告知素材传输范围，删除策略覆盖源文件与衍生文件。

上传内容、密钥、模型权重、缓存、导出文件和本地数据库不提交 Git。数据库变更通过迁移管理，锁文件进入版本管理。

### 开发阶段与验收

| 阶段 | 交付物 | 通过条件 |
|---|---|---|
| 技术验证 | 样本集、媒体预览与导出、模型效果记录 | 主要输入格式可处理，核心能力与成本可接受 |
| 基础闭环 | 上传、手动编排、保存、导出 | 无 AI 时仍能完成一个项目 |
| 素材理解 | 转写、描述、片段索引、搜索 | 能播放和引用检索到的具体片段 |
| 故事创作 | 意图输入、故事和可编辑分镜 | 引用有效，缺口可见，用户可调整 |
| AI 编辑 | 有限指令、确认、撤销、版本恢复 | 修改范围准确，工程通过校验 |
| 真实验证 | 用户试用、错误修复、演示材料 | 完整闭环稳定，结果与局限有证据 |

评价包括导出成功率、片段检索命中率、形成可用草稿的时间、用户修改次数、个人表达满意度，以及分析和渲染成本。检索使用人工标注的相关片段评估；时间与表达效果通过同素材手动创作和平台创作比较。具体数值目标在样本基线测量后确定。

优先测试工程编辑规则、权限、版本冲突、任务重试和媒体导出。AI 效果通过固定样本集评估，避免只展示一次成功结果。

### 下一步决策

首先确定首个演示场景与样本素材，绘制工作台交互原型，然后验证时间轴、预览、FFmpeg 输出和模型效果。基础骨架已建立；验证后完善技术版本、支持清单和性能目标，并初始化数据库迁移。

当前 Python 环境统一使用项目内 venv。当前已确定 Web 优先、生活影像叙事定位、PostgreSQL 与 pgvector、对象存储、单仓库和模块化后端。具体模型、时间轴组件、部署规格、中文产品名及团队分工待确定。

### 赛事与技术参考

- [赛事介绍与附件](https://www.swcontest.com.cn/introduce)
- 影像功能边界依据用户提供的 AI＋影像赛题全文；提交规范以最新官方附件为准。
- [pgvector](https://github.com/pgvector/pgvector)
- [Python venv](https://docs.python.org/3/library/venv.html)

### 骨架实施记录

2026年12月9日：已建立 apps/web、services/backend、packages、contracts、infra 与测试目录；后端采用项目原有 Python 3.14 venv，暂以 requirements.txt 管理依赖，不生成 uv.lock。Web 已有工作台原型，后端提供健康检查。数据库、对象存储、FFmpeg 和正式业务功能仍待实施。启动方式见本 README。

## 架构图

以下为目标架构。现阶段使用本地文件和同步渲染，模型、对象存储和任务队列尚未接通。

```mermaid
flowchart TD
    Web[Web 客户端] --> API[FastAPI 业务接口]
    Web --> Store[私有对象存储]
    API --> DB[(PostgreSQL 与 pgvector)]
    API --> Queue[Redis 任务队列]
    Queue --> Worker[Celery Worker]
    Worker --> Media[FFmpeg 媒体处理]
    Worker --> AI[模型适配层]
    Worker --> Store
    Worker --> DB
    Core[editor-core 编辑规则] --> Web
    Contract[OpenAPI 与剪辑工程契约] -.约束.-> API
    Contract -.约束.-> Web
```

## 项目目录与职责

目录右侧标注用途。省略 .gitkeep、缓存及依赖内部文件；仅有占位文件的目录尚未实现功能。后端业务模块目前主要只有 __init__.py。

```text
life-frame/                               # 项目根目录 E:\life-frame
├─ .github/                               # GitHub 仓库配置
│  └─ workflows/                          # CI 工作流位置
├─ apps/                                  # 客户端应用
│  └─ web/                                # Web 客户端
│     ├─ dist/                            # 前端构建产物，内部省略
│     ├─ node_modules/                    # 前端依赖（内部省略）
│     ├─ public/                          # 无需模块打包、按原文件提供的静态资源
│     ├─ vite.config.ts                   # 开发环境 API 代理
│     ├─ src/                             # 前端源码
│     │  ├─ app/                          # 工作台与接口调用
│     │  │  ├─ api.ts                     # 项目、素材与导出请求
│     │  │  ├─ App.tsx                    # 工作台交互
│     │  │  └─ studio.css                 # 工作台布局和样式
│     │  ├─ features/                     # 按业务划分的前端功能
│     │  │  ├─ ai-assistant/              # AI 编辑建议、确认和应用
│     │  │  ├─ assets/                    # 上传、素材详情与管理
│     │  │  │  ├─ router.py、schemas.py、models.py  # 素材接口、校验与存储
│     │  │  ├─ auth/                      # 登录与会话交互
│     │  │  ├─ editor/                    # 时间轴、属性面板与编辑交互
│     │  │  ├─ exports/                   # 提交导出与查看任务状态
│     │  │  ├─ preview/                   # 播放器与预览控制
│     │  │  ├─ projects/                  # 项目列表、创建与管理
│     │  │  │  ├─ router.py、schemas.py、models.py  # 项目接口、校验与存储
│     │  │  ├─ search/                    # 语义搜索与片段定位
│     │  │  └─ story/                     # 创作意图、故事段落与分镜
│     │  ├─ pages/                        # 页面组合层
│     │  ├─ shared/                       # 跨业务通用代码
│     │  │  ├─ hooks/                     # 与具体业务无关的 React hooks
│     │  │  ├─ lib/                       # 通用客户端工具
│     │  │  ├─ styles/                    # 基础样式与设计变量
│     │  │  └─ ui/                        # 通用视觉组件，例如按钮和弹窗
│     │  └─ main.tsx                      # React 挂载入口，挂载创作工作台
│     ├─ index.html                       # Vite HTML 入口，提供 root 挂载节点
│     ├─ package.json                     # Web 依赖及 dev/build 命令
│     └─ tsconfig.json                    # TypeScript 类型检查和 JSX 编译设置
├─ contracts/                             # 前后端共享接口与工程契约
│  ├─ timeline/                           # 剪辑工程格式与版本迁移规则
│  │  └─ examples/                        # 前后端共享的工程样例，用于验证格式与解释保持一致
│  └─ openapi.json                        # 从后端生成的 HTTP 契约，更新接口后重新导出
├─ docs/                                  # 后续专项资料，项目说明统一见本文件
│  ├─ architecture/                       # 模块边界、契约与架构决策
│  ├─ development/                        # 本地启动、协作约定和文件导航
│  └─ product/                            # 功能流程、页面和验收条件
├─ infra/                                 # 部署及基础服务配置
│  ├─ docker/                             # 应用容器构建文件位置，当前未创建 Dockerfile
│  ├─ proxy/                              # 反向代理配置位置，后续处理前端、API 和上传访问
│  └─ compose.yaml                        # 开发用 PostgreSQL、Redis 配置
├─ life-frame/                            # Python 3.14 虚拟环境（内部省略）
├─ node_modules/                          # 前端依赖（内部省略）
├─ packages/                              # 可复用的客户端公共包
│  ├─ api-client/                         # 后端 OpenAPI 的 TypeScript 客户端位置
│  │  ├─ src/                             # 生成的接口类型与调用方法位置
│  │  └─ package.json                     # 公共包名称与版本配置
│  └─ editor-core/                        # 纯 TypeScript 编辑规则
│     ├─ src/                             # 纯 TypeScript 编辑逻辑
│     │  ├─ commands/                     # 添加、移动、裁剪、删除等编辑命令
│     │  ├─ document/                     # 剪辑工程类型、加载与格式迁移
│     │  ├─ history/                      # 编辑操作历史、撤销和重做
│     │  └─ validation/                   # 客户端工程校验，检查引用与时间范围；后端另做权威校验
│     ├─ tests/                           # 编辑命令、时间规则和历史行为的单元测试
│     └─ package.json                     # 公共包名称与版本配置
├─ scripts/                               # 开发辅助脚本
├─ services/                              # 服务端应用
│  └─ backend/                            # Python API 与后台任务
│     ├─ migrations/                      # Alembic 数据库迁移脚本位置
│     ├─ src/                             # Python 源码根目录
│     │  ├─ lifeframe/                    # 应用包
│     │  │  ├─ core/                      # 全局配置、日志、错误和认证基础设施
│     │  │  │  ├─ config.py    # 环境配置
│     │  │  │  └─ __init__.py             # Python 包标记
│     │  │  ├─ db/                        # 数据库连接、会话和 ORM 基类
│     │  │  │  ├─ session.py   # SQLAlchemy 会话
│     │  │  │  └─ __init__.py             # Python 包标记
│     │  │  ├─ integrations/              # 外部服务适配层
│     │  │  │  ├─ ai/                     # 模型供应商适配、超时和返回值转换
│     │  │  │  │  └─ __init__.py          # Python 包标记
│     │  │  │  └─ storage/                # 对象存储的上传授权、下载和文件操作适配
│     │  │  │     └─ __init__.py          # Python 包标记
│     │  │  ├─ media/                     # FFmpeg 等媒体处理封装
│     │  │  │  ├─ render.py    # FFmpeg 分镜合成
│     │  │  │  └─ __init__.py             # Python 包标记
│     │  │  ├─ modules/                   # 按业务划分的后端模块
│     │  │  │  ├─ analysis/               # 素材分析流程、时间位置与模型运行记录
│     │  │  │  │  └─ __init__.py          # Python 包标记
│     │  │  │  ├─ assets/                 # 素材归属、存储引用和生命周期
│     │  │  │  │  ├─ router.py、schemas.py、models.py  # 素材接口、校验与存储
│     │  │  │  │  └─ __init__.py          # Python 包标记
│     │  │  │  ├─ auth/                   # 用户身份与权限服务
│     │  │  │  │  └─ __init__.py          # Python 包标记
│     │  │  │  ├─ editing/                # 工程校验、版本保存与编辑指令应用
│     │  │  │  │  └─ __init__.py          # Python 包标记
│     │  │  │  ├─ exports/                # 绑定固定版本、安排渲染与登记成片
│     │  │  │  │  └─ __init__.py          # Python 包标记
│     │  │  │  ├─ jobs/                   # 持久任务状态、失败信息与重试管理
│     │  │  │  │  └─ __init__.py          # Python 包标记
│     │  │  │  ├─ projects/               # 项目元信息与素材关联
│     │  │  │  │  ├─ router.py、schemas.py、models.py  # 项目接口、校验与存储
│     │  │  │  │  └─ __init__.py          # Python 包标记
│     │  │  │  ├─ search/                 # 授权范围内的语义检索和候选排序
│     │  │  │  │  └─ __init__.py          # Python 包标记
│     │  │  │  └─ stories/                # 创作意图与故事分镜规划
│     │  │  │     ├─ router.py    # 文案生成、成片导出
│     │  │  │     └─ __init__.py          # Python 包标记
│     │  │  ├─ __init__.py                # Python 包标记
│     │  │  ├─ main.py                    # FastAPI 装配入口，提供进程健康检查
│     │  │  └─ worker.py                  # Celery 入口，读取 REDIS_URL；当前未注册任务
│     │  └─ lifeframe_backend.egg-info/   # Python 可编辑安装元数据，内部省略
│     ├─ tests/                           # 后端测试目录
│     │  ├─ fixtures/                     # 小型且有使用权限的测试素材，不放真实私人影像或大视频
│     │  ├─ integration/                  # 数据库、存储和任务组件的集成验证
│     │  └─ unit/                         # 不依赖外部服务的业务和校验测试
│     ├─ pyproject.toml                   # Python 包元信息、版本约束与构建配置
│     └─ requirements.txt                 # 转向根 requirements.txt 的 pip 包含文件
├─ tests/                                 # 跨应用测试
│  └─ e2e/                                # 从用户角度验证上传、创作到导出
├─ alembic.ini                            # 数据库迁移配置
├─ run.py                                 # IDE 一键启动本地工作台和后端
├─ start-api.ps1                          # 启动本地数据库、迁移及 API
├─ .env.example                           # 环境变量模板（不含真实密钥）
├─ .gitignore                             # 排除依赖、venv、缓存和本地敏感配置
├─ README.md                              # 统一项目说明：需求、架构、目录职责、启动与协作
├─ package.json                           # 根 workspace 元信息、包管理器版本和统一脚本
├─ pnpm-lock.yaml                         # pnpm 生成的依赖锁；随依赖变更提交
├─ pnpm-workspace.yaml                    # 声明 workspace 包范围与 esbuild 构建许可
├─ requirements.lock.txt                  # Python 3.14 Windows 依赖版本快照
└─ requirements.txt                       # 后端直接依赖输入，供 pip install -r 使用
```

后端业务模块按需增加：`router.py` 处理 HTTP，`schemas.py` 定义请求响应，`models.py` 定义 ORM，`service.py` 实现业务规则，`repository.py` 管理查询，`tasks.py` 提供异步任务入口。

虚拟环境中的 `Scripts/` 放解释器、激活脚本和工具入口，`Lib/` 放第三方依赖，`Include/` 放扩展头文件，`pyvenv.cfg` 记录基础解释器。它们由环境工具管理。

## 多人协作规则

### 新成员上手

先阅读本 README 的项目需求、项目目录与职责和环境启动章节。团队尚未分配模块负责人。

### 功能开发放在哪里

以素材上传为例：前端交互在 features/assets，页面组合在 pages，后端接口和权限业务在 modules/assets，对象存储连接在 integrations/storage，异步转码在 assets 的任务入口调用 media。时间轴的通用编辑规则进入 editor-core。不要在页面中写服务端规则，或在 router 中直接调用媒体命令。

### 接口与数据变更

后端 schemas 定义请求响应，导出 OpenAPI 后更新客户端；客户端生成脚本尚待实现。改变契约时同时说明兼容性和前端迁移。剪辑格式由 contracts/timeline 管理，变更携带格式版本和共享样例。数据库变化通过 Alembic 迁移；新增迁移后提交版本脚本。

### 提交与评审

开发前确认需求范围、输入输出、验收方式和影响模块。每个分支聚焦一个功能；提交前检查敏感信息、依赖变更和文档。PR 写清问题、行为变化、验证结果及未完成内容。功能变更由熟悉对应模块的成员评审，跨模块变更让双方参与；确定团队成员后再配置 CODEOWNERS。

### 代码说明与验证

注释解释设计原因、输入限制和副作用，复杂公共接口使用 docstring 或 JSDoc；不要逐行复述代码。模块职责、入口、当前状态和使用示例统一写在本 README。新增文件或调整目录时同步维护本 README。

前端执行 pnpm run build；后端执行 python -m pip check，并为涉及的业务规则运行相应测试。当前测试目录为空，不能声称已有测试覆盖。外部服务未就绪时明确记录未验证部分。CI 目录当前为空，提交检查暂需人工运行。

### 环境与生成文件

使用项目内 life-frame/ venv，不使用 Conda。不要提交 venv、node_modules、dist、密钥、私人素材或缓存。修改 requirements.txt 后同步记录经过验证的版本快照；更新前端依赖时提交 pnpm-lock.yaml。生成客户端、OpenAPI 和迁移需在评审中说明生成方式，避免手工改动生成代码。



## 前端工作台原型

默认载入“山海之间”示例。导入自己的照片或视频会替换示例并创建项目。支持 JPEG、PNG、WebP、MP4、MOV、WebM，单个文件上限 512 MB。点击顶部项目菜单可以新建或切换作品。拖动分镜排序，填写想法，选择风格后生成旁白和发布文案。修改后点击保存，刷新当前链接可以恢复项目。移除素材会删除本地副本。

示例图片位于 apps/web/public/demo/，来自 Unsplash，按编号对应原图。

- [0.jpg](https://images.unsplash.com/photo-1473116763249-2faaef81ccda)
- [2.jpg](https://images.unsplash.com/photo-1500375592092-40eb2168fd21)
- [3.jpg](https://images.unsplash.com/photo-1470252649378-9c29740c9fa8)
- [4.jpg](https://images.unsplash.com/photo-1507525428034-b723cf961d3e)
- [5.jpg](https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05)
- [6.jpg](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b)
- [7.jpg](https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1)

`apps/web/src/main.tsx` 挂载 `app/App.tsx`；`app/App.tsx` 实现素材上传、选择和移除、创作参数、原始素材预览与文案编辑；`app/studio.css` 提供深色工作台、分镜序列与移动端响应式样式。

文案由本地模板拼接用户原文、风格与素材数量，尚无 AI 内容理解。导出文案会下载当前文本。无声 MP4 最多使用 20 份素材，均分 30、60 或 90 秒，长视频从开头截取，短视频定格补足。画面等比缩放并补黑边，文案不会烧录成字幕。同步渲染超时为 180 秒。

Git 已初始化；现有骨架和前端工作台分开提交。提交前运行 `pnpm run build` 和 `git diff --check`。


前端启动辅助脚本 `start-web.ps1` 调用 PATH 中的 pnpm.cmd，不再依赖 Codex 内置运行环境；可选 -Build 执行构建。
