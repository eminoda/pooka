# Pooka 项目全景 Roadmap

本文是 MVP 完成后的长期 Todo List。优先级会随真实使用反馈调整，但架构边界继续遵循 PageDocument、ToolGateway、Runtime 与 Renderer 分层。

## P1 · 页面搭建能力

- [x] 通用页面结构 Tool：`node.add`、`node.update`、`node.remove`、`node.move`
- [x] 通用交互编排 Tool：`action.add`、`action.update`、`eventBinding.add`、`eventBinding.update`
- [x] 通用数据编排 Tool：`query.add`、`query.update`、`binding.add`、`binding.update`
- [x] 标准页面模板：`list`、`detail`、`create`、`edit`
- [x] 按钮、表格行操作、表单提交、弹框打开/关闭的统一设计闭环
- [x] 页面模板中心与新建页面向导

## P2 · 组件与后管能力

- [ ] Descriptions、Statistic、Tabs、Card、Drawer
- [ ] Tree、TreeTable、Transfer、Cascader
- [ ] DateRange、Upload、RichText、CodeEditor
- [ ] Chart、Metric、Dashboard Grid
- [ ] Advanced Search、Saved View、Column Settings
- [ ] Batch Action、Inline Edit、Expandable Row
- [ ] Navigation、Breadcrumb、Permission Boundary

## P3 · 编辑器体验

- [ ] AST Tree、属性面板与可视化选择
- [ ] 拖拽布局、吸附、快捷键与命令面板
- [ ] 属性级 Transaction Diff
- [ ] Timeline、Checkpoint 与版本比较
- [ ] Desktop、Tablet、Mobile 响应式预览
- [ ] Preview 沙箱、CSP 与跨域资源代理
- [ ] Accessibility Inspector

## P4 · AI Agent

- [ ] 多模型 Provider 与模型路由
- [ ] 会话持久化、摘要、检索与上下文预算
- [ ] Selection、错误、数据 Schema 等精细 Context Resolver
- [ ] Plan/Execute/Verify 多阶段 Agent
- [ ] Tool 并行、重试、补偿与幂等
- [ ] 属性级 Diff 预览与批量确认
- [ ] Prompt、Tool 与模型评测集
- [ ] Token、延迟、成功率和成本面板

## P5 · Data 与 Integration

- [ ] OpenAPI/JSON Schema 导入
- [ ] REST、GraphQL、SQL 与 RPC DataSource
- [ ] Secret Vault 与环境变量管理
- [ ] Mock Server、Fixture 与数据生成
- [ ] Query Cache、分页、实时更新与离线策略
- [ ] Webhook、消息队列和异步任务
- [ ] 企业 API Gateway 与网络代理

## P6 · Feature 与 Plugin 生态

- [ ] Feature 依赖、冲突、迁移与版本协商
- [ ] Plugin Manifest、安装、启停与隔离
- [ ] 第三方 Node、Feature、Tool 注册协议
- [ ] Plugin Capability 与供应链安全扫描
- [ ] Marketplace、评分、版本与兼容矩阵
- [ ] Design Token Preset 与主题包市场

## P7 · 工程与质量

- [ ] ESLint、Prettier 与依赖边界规则
- [ ] Schema/Tool/Plugin Contract Tests
- [ ] Visual Regression 基线与多主题矩阵
- [ ] Accessibility、性能与安全 E2E
- [ ] 性能预算、Bundle 分析与懒加载
- [ ] Migration Test 与向后兼容门禁
- [ ] CI/CD、Preview Deployment 与 Release Automation
- [ ] Storybook 或独立组件实验室

## P8 · 产品化基础

- [ ] 项目、页面、会话的正式工作区模型
- [ ] 自动保存、恢复、复制、归档与回收站
- [ ] 文档乐观锁、分支、版本快照与冲突处理
- [ ] 本地文件存储向数据库/对象存储迁移方案
- [ ] 多人协作、光标、评论与审阅

## P9 · 账户、权限与持久化

- [ ] Authentication、组织、成员与 RBAC
- [ ] PostgreSQL 持久化与对象存储
- [ ] Audit Log、数据保留与合规策略
- [ ] Rate Limit、Quota、Budget 与滥用防护

## P10 · 运维与治理

- [ ] Structured Logging、Metrics 与 Tracing
- [ ] Error Tracking 与用户问题诊断包
- [ ] Feature Flag 与灰度发布
- [ ] Backup、Restore 与灾难恢复演练
- [ ] SLA、Runbook 与状态页

## P11 · 开放与商业化

- [ ] CLI 与 Headless Kernel SDK
- [ ] Embed SDK 与白标能力
- [ ] Cloud 与 Self-hosted 部署方案
- [ ] 团队套餐、用量计费与许可协议
- [ ] 示例库、教程、插件开发文档
- [ ] 社区贡献规范与 RFC 流程
