# TrialPilot 开发约束

范围限定在 trialpilot/。先阅读 README.md 和 DECISIONS.md。以 engine.js 的规则和手册为准，浏览器和 CLI 共用同一套校验。

- 输入仅限匿名快照。禁止写入密钥，禁止添加自动发送、后台追踪或默认联网分析。
- 任何模型调用前先排除 paid、optout。不得允许模型选择客户编号或提交任意 SQL。
- 规则变更在 DECISIONS.md 写明业务假设、影响和回退方法。新增手册时同步测试。
- 从本目录运行 node --test test.cjs 和 node --check app.js。浏览器复测重复行、拒联、编辑撤销审核、未审核草稿不导出以及窄屏。
- 交接时报告改动、验证命令、仍未验证的能力。不要将模拟样例写为客户结果。
