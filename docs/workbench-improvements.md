# 工作台检查与改进记录

本轮按用户“检查一遍并改进”的要求，在原项目目录内完成修复。保留已有 AGENTS.md 和站点身份，没有执行会清理真实或示例业务记录的集成脚本。用户随后明确要求“发布”，授权推送这些改进并更新现有公开站点，保持工作区成员权限。

## 登录与使用流程

- 匿名访问转到公开的 `/login` 页面；只有点击登录按钮才开始 Sites / ChatGPT 认证。
- 退出链接统一返回登录页，避免再次触发自动登录；账号菜单和侧栏文字入口在手机上也可使用。
- 权限或加载错误显示当前登录账号和可操作的重新加载、退出切换入口，不显示未知底层异常细节。
- 编辑关闭、Escape、遮罩点击和离页均保护未保存内容；保存工作项时存在未发表评论会明确提示。
- 登录失效的重新认证入口放在编辑窗口内。使用可编辑字段白名单暂存当前标签页草稿，按原账号及有效期恢复，保留原始基线用于并发冲突检查。
- 非 JSON 网关响应和 401/403 返回明确提示；同步结果不会将工作区 revision 回退。
- 从需求流程表切到 Bug 页面时回到兼容视图；混合任务看板显示待复测和已取消工作项；按开发人员筛选时仍能追踪关联需求。

## 数据完整性

独立后端审阅复现并新增回归测试后修复：

1. 分块边界拆开 emoji 代理对，在逐块 UTF-8 保存时损坏正文。现在切块会保留完整代理对。
2. 按成员当前姓名识别评论导致改名后误删历史真实评论。现在新增评论会保留目标，同时兼容保留旧格式的带评论目标。
3. 清理示例断开真实任务、版本的需求和用例关联。现在先计算保留引用，保留对应工作项、需求、用例和项目，再清理其余示例。

没有修改数据库表结构或应用线上迁移。本次不修复已经发生的正文损坏，也不从备份恢复历史已删除内容；如发现历史数据异常，需要另行确认其来源与可用备份。

## 验证范围

执行命令：`npm test`、`npm run check`、Sites `build-site.mjs`、`node scripts/auth-smoke-test.mjs`。

最终结果：27 项业务/回归测试通过，9 项本机认证检查通过，TypeScript 检查和生产构建通过。两轮独立审阅发现的 5 项 Important 已修复，并通过回归或实际浏览器流程验证。

浏览器检查使用本机模拟身份，未保存测试任务或发表评论：登录、退出、未保存关闭提醒、未发表评论拦截、会话失效后重登恢复草稿、Bug 看板与流程视图切换、桌面登录页、390px 手机布局和账号菜单。

真实线上 ChatGPT OAuth、其他成员账号和真实网络断线环境未在本轮改进验证中操作。此次按用户后续授权通过 Sites 发布，最终部署状态以平台返回结果为准。

## 修改位置

| 范围 | 文件 |
| --- | --- |
| 登录、退出和账号入口 | `app/login/page.tsx`、`app/chatgpt-auth.ts`、`app/page.tsx`、`components/account-menu.tsx`、`lib/auth-paths.ts` |
| 草稿、提示和视图行为 | `components/editors.tsx`、`components/workbench.tsx`、`components/views.tsx`、`app/globals.css`、`lib/editing.ts`、`lib/editor-draft.ts`、`lib/client-response.ts`、`lib/workflow-views.ts` |
| 共享数据完整性 | `lib/persistence.ts`、`lib/domain.ts` |
| 回归与说明 | `tests/review-regressions.test.ts`、`tests/usability.test.ts`、`scripts/auth-smoke-test.mjs`、`package.json`、`README.md`、本记录及对应计划 |
