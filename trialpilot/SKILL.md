---
name: trialpilot-review
description: Review an anonymized TrialPilot customer queue, inspect priority evidence and draft a follow-up for human approval.
---

在 TrialPilot 目录阅读 AGENTS.md 和 README.md。使用者没有提供可用于分析的脱敏 CSV 时，使用 node agent.cjs 内置演示。不要读取无关文件。

1. 运行 node agent.cjs 或 node agent.cjs <指定的脱敏文件.csv>。校验失败时仅报告行号和问题。空队列停止。
2. 从 summary 返回按阶段的客户量和优先处理量。检查 top 的 status、facts、guide 和 metric。不得推断客户身份、价格、付费意愿或产品承诺。
3. 给出首要客户的优先级解释、一封不超过 80 个英文单词的草稿和一项复盘目标。保留待人工审核标记。不要发送、上传原文件或自行启用付费模型。
4. 如用户提供后续观察，分开记录事实和推测，不能将审核通过视作发送或转化。
