# 项目协作约定

本文适用于 `team-workbench/` 及其子目录。先遵循用户当前指令和适用的上级约定，再遵循本文；子目录如有更具体的 `AGENTS.md`，处理对应目录时一并读取。

## 项目定位

- 「同频」是中文团队交付工作台，将需求、设计、前后端任务、测试、Bug、文档、人员进度和版本交付关联起来。
- 技术栈为 TypeScript、React、Vinext、Vite、Cloudflare Workers、D1、Drizzle 和 R2。保留现有 Sites 运行与构建集成，不按普通 Next.js 项目直接替换启动、认证或部署方式。
- 仪表板、列表、看板、流程跟踪和团队进度使用同一份工作区数据。统计从实际记录派生，不能为页面效果另造进度或重复维护数据源。
- 当前仅记录测试结果和业务版本交付状态，不运行用户代码、不自动执行测试、不部署所管理的其他项目。第三方工具目前通过链接关联；不得将未接入的同步能力描述为已实现。

## 沟通与工作方式

- 默认使用简体中文，先说明结果或关键发现；代码、命令、路径、技术名称和报错保留原文。
- 开始前确认工作目录、工具版本、写入权限和 `git status --short`，保留已有未提交修改。
- 先读 `README.md`、`package.json` 和相关实现。历史计划与 `docs/progress.md` 可提供背景，但当前源码和实际验证结果决定现状。
- 在原项目目录内采用最小改动，复用现有组件和业务函数，不做无关重构、迁移或全文件格式化。
- 新增功能和修复缺陷时补充相关测试；只改文档时做文档和差异检查，不必启动服务或重跑完整业务测试。
- 不确定的内容明确标注，不能把“已执行命令”表述成“验证通过”。

## 目录职责

| 路径 | 职责与修改位置 |
| --- | --- |
| `app/page.tsx`、`app/layout.tsx`、`app/globals.css` | 服务端页面入口、站点元信息和响应式样式 |
| `app/chatgpt-auth.ts` | Sites / ChatGPT 身份读取及登录、退出路径 |
| `app/api/workspace/route.ts` | 读取共享工作区、验证版本并提交业务操作 |
| `app/api/files/` | 附件上传及授权下载 |
| `components/workbench.tsx` | 工作台导航、筛选、编辑状态与 API 调用 |
| `components/views.tsx` | 仪表板、流程跟踪、项目、文档、团队、测试和版本视图 |
| `components/editors.tsx` | 各类记录的编辑、评论和附件交互 |
| `components/ui.tsx`、`components/ui/` | 项目 UI 辅助组件与现有通用组件，新增前先检查可复用能力 |
| `lib/model.ts`、`lib/seed.ts` | 共享类型、状态定义和明确标注的虚构示例数据 |
| `lib/domain.ts` | 权限、输入验证、状态操作、进度统计、交付检查和示例清理 |
| `lib/editing.ts` | 可编辑字段白名单、字段指纹和并发合并 |
| `lib/persistence.ts`、`lib/server.ts` | 工作区序列化与分块、D1 原子读写和服务端身份检查 |
| `db/schema.ts`、`drizzle/` | Drizzle 表结构、SQL 迁移及其元数据 |
| `worker/`、`vite.config.ts`、`scripts/vite/` | Worker 入口及 Sites/Vinext 运行集成，修改前先读相关实现 |
| `scripts/preview.ps1` | Windows 本机预览入口与当前进程 Node 选择 |
| `scripts/integration-test.mjs`、`scripts/storage-integration-test.mjs` | 会写入本地数据的接口、长文档与并发专项检查 |
| `tests/` | Node 内置测试运行器执行的业务与回归测试 |
| `hooks/`、`public/`、`docs/` | 共享 Hook、静态资源及项目说明、设计与进度记录 |

## 环境与常用命令

- 本机使用 Windows + PowerShell。命令在项目根目录执行，搜索优先用 `rg` / `rg --files`。
- `package.json` 要求 Node.js `>=22.13.0`。先验证 `node --version`；本机曾出现默认 `node` 指向未配置 nvm shim 的情况，不假定 PATH 中的命令可用。
- 启动预览优先使用 `scripts/preview.ps1`。它会寻找可用 Node 或现有 Codex Node 运行时，只修改当前进程 PATH；不要硬编码某次 Codex 运行时的版本目录。
- npm 同样需要验证可用性。依赖和工具缓存留在项目内，不擅自全局安装工具、切换系统 Node 或修改全局配置。
- 仅在依赖缺失或依赖输入变化时安装；通过已安装 Sites 技能提供的 `install-dependencies.mjs` 执行，保留现有锁文件和包管理器。

```powershell
# 本机开发预览，默认 http://127.0.0.1:5173/
.\scripts\preview.ps1

# 标准 Node/npm 环境下的等价开发入口
npm run dev -- --hostname 127.0.0.1 --port 5173

# 业务与回归测试
npm test

# TypeScript 检查
npm run check
```

生产构建通过 Sites 提供的构建入口执行。先从当前已安装的 Sites 技能解析插件根目录，再使用下面的命令；`$sitesPluginRoot` 不是固定的仓库路径：

```powershell
node "$sitesPluginRoot\scripts\build-site.mjs"
```

`npm start` 用于本地运行已构建的 Worker，不是发布命令，也不等同于带模拟登录的开发预览。只在需要检查构建产物时使用。

## 验证范围与测试副作用

- 业务规则、权限、统计、状态流转和并发合并变更：至少运行 `npm test`、`npm run check`；按改动补充回归用例。
- 页面、组件、路由、运行配置或存储变更：再执行 Sites 生产构建；涉及交互时检查相关浏览器流程及手机布局，保留键盘访问和弹窗焦点处理。
- 只有相关风险需要时才运行下列集成检查，前提是本机开发服务已启动、数据库迁移已应用，并且保留测试所需的示例项目和成员：

```powershell
node scripts/integration-test.mjs
node --experimental-strip-types scripts/storage-integration-test.mjs
```

- `integration-test.mjs` 只允许本机地址，会创建 `[QA]` 任务、文档和附件，不会自行清理全部测试记录。
- `storage-integration-test.mjs` 固定访问 `127.0.0.1:5173`，会保存大段文档、检查并发行为，并直接事务修改 `.wrangler/state/v3/d1` 中的本地 SQLite 数据。它会清理按脚本约定匹配的 QA 记录及修正特定示例状态，不是只读检查。
- 不在含有重要真实工作内容的本地数据库上直接运行专项检查；先使用可丢弃的本地测试数据或确认备份。不得将这些脚本改指向线上来完成常规验证。
- `npm run lint` 已存在；仅在用户要求或改动涉及的项目检查需要时运行，不借此进行全仓无关修复。
- 交付时说明改动文件、实际执行的检查及结果、未验证项。不要使用历史测试次数证明当前改动通过。

## 身份、权限与并发约束

- 所有共享记录和附件接口必须在服务端检查登录身份和工作区成员权限；不能只隐藏前端按钮。`admin`、`member`、`viewer` 的行为以 `lib/domain.ts` 为准。
- 公开的是站点入口，不代表工作区数据匿名可读或可写。生产环境只有 `WORKSPACE_OWNER_EMAIL` 对应的站点拥有者能够初始化管理员；缺失配置时拒绝初始化，不能改回“第一个访问者成为管理员”。
- `WORKSPACE_OWNER_EMAIL` 通过 Sites 服务端 secret 配置，不能写入源码、浏览器包或示例内容。本机 `Seedy / seedy@sites.test` 是开发模拟身份，不能用于生产认证。
- 保留 Sites 托管的登录和身份集成，不自行实现保留的 `/signin-with-chatgpt`、`/signout-with-chatgpt`、`/callback` 路由。
- 使用 `buildSaveAction` 的可编辑字段白名单，避免将正文历史、评论等服务端维护内容整体回传。
- 保留工作区 `revision` 检查与原子写入。不同字段变更可以合并，同字段冲突必须明确拒绝覆盖并保留草稿；不能刷新版本号后直接用旧表单覆盖最新记录。
- 文档与评论保持安全文本渲染，外部链接验证 HTTP/HTTPS；不执行用户提供的 HTML、脚本或代码。

## 数据、迁移和业务不变量

- `.openai/hosting.json` 是站点身份与绑定来源。保留现有 `project_id`、`DB` 和 `BUCKET`，不为现有项目重新注册站点。
- D1 保存共享记录，R2 保存附件；浏览器存储不能替代跨设备、跨会话的工作区数据源。
- 保留工作区分块存储和批处理原子性，兼容既有单行格式，不能退回整份工作区单行写入。当前分块长度和工作区容量限制见 `lib/persistence.ts`。
- 修改迁移前先说明数据影响。先改 `db/schema.ts`，再运行 `npm run db:generate` 并检查生成的 SQL、快照和 journal；已应用的迁移不改写，后续变化追加迁移。
- 本地数据库与线上数据库相互独立。本地迁移使用 `--local`、构建生成的配置及 `.wrangler/state`，只应用尚未执行的迁移；不能为排查本地问题使用 `--remote`。
- 完成率不计取消和归档项；待复测 Bug 不算完成。测试通过率以已执行用例为分母，未执行和受阻另列。没有安排的环节不能显示为已完成。
- 版本交付检查不能跳过关联工作项、测试和严重 Bug 的条件；“确认已发布”只记录业务交付，不触发实际代码部署。
- 示例清理保留真实新增内容、真实活动和有效关联，以及带真实评论或附件的目标。不能通过重置整个工作区来清理测试或示例数据。
- 修改容量、历史版本或附件限制时，同步相关服务端验证、界面说明、测试和 README，不静默截断用户内容。

## 文件与发布边界

- 不读取、输出或提交 `.env*`、`.dev.vars*`、密钥、私有凭据和短期 Git token。必要的运行时配置通过受支持的工具设置，凭据仅按工具约定在会话内存和隐藏 stdin 中传递。
- 不提交 `node_modules/`、`dist/`、`.next/`、`.vinext/`、`.wrangler/`、`.sites-runtime/`、`outputs/`、`*.tsbuildinfo` 等生成物或本地状态；保持 `.gitignore` 有效，不修改生成文件代替源码。
- 不删除原始文件、不清理未提交修改、不重置数据库、不执行不可恢复覆盖。项目级可撤销调整直接处理；扩大范围或出现新风险时再说明。
- `git push`、部署发布、修改站点受众、系统级安装和全局配置修改需要当前任务的对应授权；已明确授权的同一操作不重复确认。此前一次发布授权不等于之后所有修改均可自动上线。
- 发布时遵循当前 Sites 技能：同步源码、验证并打包，再保存版本和部署。保存版本与部署分开判断，只有部署结果确认成功才能声称已上线；失败或状态不明时保留版本和部署 ID，先查清已有尝试再重试。
- 站点当前入口为公开访问，工作区数据仍受应用权限保护。发布前核验实际受众，不擅自扩大或缩小；需要变更受众时以用户明确选择为准。
- 单纯创建或修改 `AGENTS.md`、README 等文档，不附带推送、部署或改动线上设置。
