# SDD ledger — plan: docs/superpowers/plans/2026-12-08-team-workbench.md

Ruling: 用户“直接做”覆盖需求问答和计划确认，原地新建独立子项目，由主代理连续执行；最后按技能安排一次独立审阅。
Pre-flight: Task 2 consumes the Workspace, Action and derived metrics implemented in Task 1. API is GET {state,revision,me}; POST {action,revision}. Files use multipart POST /api/files and authorized GET /api/files/[id].
Environment: default node is an unconfigured nvm shim; use existing Codex Node v24.22.3 process-locally. npm is bootstrapped inside ignored .sites-runtime, no global changes.

Task 1: complete — D1/R2 authenticated API, domain logic, 15 domain/regression tests; first verified RED before GREEN. Migrations 0000 and 0001 create new project-local tables, applied only locally.
Task 2: complete — all 10 areas, list/board/workflow tracking, editor dialogs, comments, doc history, files and exports. Browser verified task creation reflected in my work; workflow tracking, doc reading, tests, team and blocked-release UI; desktop 1440 and mobile 390 viewport checks, no page horizontal overflow.
Final review: independent reviewer found 4 Important issues, all addressed. No deferred minors reported.
Final: fixed stale retry overwrites — field fingerprint merge and same-field rejection tests RED→GREEN, plus live API concurrent-edit checks.
Final: fixed oversized documents — editable-field-only payload and transactional multi-row storage tests RED→GREEN; actual 100000-character document saved 5 times with 5 chunk rows and retained history.
Final: fixed cross-project demo Bug links — all demo work items can be saved test RED→GREEN; local sample links repaired.
Final: fixed demo cleanup losing genuine work — preserves real activity and document/project, attachment and comment targets, test RED→GREEN.
Verification: Node domain suite 15/15; API integration checks 11/11; storage/concurrency checks 6/6; TypeScript noEmit and Sites production build passed. Temporary records created by this chat's QA workflows cleaned from local shared records without resetting other workspace data.
Publication: 用户于 2026-12-08 明确要求“发布此站点”，已授权推送本站源码。过程中站点分享范围变为 public，已向用户核实，用户明确选择“公开访问”。初始私有发布保护拒绝部署，保存版本但未启动发布；新修订按 public 范围部署。
Public initialization protection: 公开发布前新增拥有者初始化邮箱校验，其他登录账号不能抢先成为管理员；测试已先 RED 再实现。运行时邮箱通过 Sites 服务端 secret 配置，不写入源码。

## 工作台检查与改进

用户后续要求检查并改进，按原目录约定保留未跟踪的 AGENTS.md。范围为本地代码修复与验证，不重复使用此前发布授权。
已完成公开登录页、文字退出入口、账号菜单、未保存提醒、评论保存保护、同账号重登草稿恢复、网关/会话错误提示、工作视图兼容与看板状态修复。
独立审阅复现并修复 emoji 分块损坏、改名后真实评论误清理、真实记录引用被断开；最终审阅另两项草稿保护缺口也已修复。
最终验证：npm test 27/27，npm run check 通过，auth-smoke-test 9/9，Sites 生产构建通过。本机浏览器验证登录/退出、关闭草稿确认、未发表评论、会话失效后重登恢复、Bug 视图切换、桌面及 390px 手机布局与退出入口。
没有运行数据写入/清理专项脚本，没有改变数据库表结构、站点受众或线上配置，没有推送或部署。本轮细节见 docs/workbench-improvements.md。

后续发布授权：用户明确要求“发布”，授权推送本轮修复及相关项目文档，并更新现有 Sites 站点。发布前已核实站点仍为 public，保持该受众和既有工作区权限，不变更数据库表结构或运行时 secret。发布结果以 Sites 部署记录为准。
