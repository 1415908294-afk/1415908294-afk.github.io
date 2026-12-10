# SignalDesk

把用户反馈与研究材料转成可追溯的产品需求。MIT开源，提供 GitHub Pages 浏览器版与 Python / SQLite 本地版。

在线使用：https://1415908294-afk.github.io/signaldesk/

源码位于本仓库的 `signaldesk/` 子目录，本目录单独采用MIT许可。下载仓库后进入 `signaldesk/local` 启动本地后端。

## 现在能做什么

- 项目隔离、CSV批量预览导入、原话去重、人工审核。
- 反馈关联多条需求，负责人、优先级、四状态看板、变更历史及验收结果。
- DeepSeek / OpenAI-compatible JSON分析，证据ID校验，人工确认后转需求。
- 研究报告、需求交接Markdown导出；浏览器版支持完整JSON备份恢复。
- 默认24条合成反馈、6条模拟需求及1份明确标记的示例报告，无需密钥即可体验主要工作流。

## 两种运行方式

### 浏览器版

直接打开部署链接。数据仅保存在当前站点的浏览器存储，密钥仅保存在当前页面内存。换浏览器或清理站点数据会影响数据，请定期导出备份。首次成功访问后缓存应用文件供离线基本使用；模型分析需要联网。

在“AI研究助手 → 配置 API”填写 **你自己的** HTTPS基础地址、模型名与密钥。只有点击“分析所选反馈”才会向该地址发送选中的资料，并可能产生费用。

浏览器直连要求服务商允许CORS。网络/跨域失败时有明确提示，可改用下面的本地后端版。密钥不进入GitHub、localStorage、导出文件或Service Worker缓存。不要把私密材料发给不可信接口。

### 本地后端版（Python 3.10+，无第三方依赖）

```bash
cd local
python server.py
```

访问 `http://127.0.0.1:8766/`。数据使用本机SQLite，默认绑定回环地址；模型调用由Python服务端转发，不受浏览器上游CORS限制。设置API可在界面完成（进程内存），也可通过环境变量 `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL`、`DEEPSEEK_MODEL` 设置。不要将真实密钥写入源码或提交到Git。

本地版不自动包含任何人的数据库；新安装从空白项目开始。完整数据库备份需关闭服务后复制 `workspace.sqlite3`。本地JSON导出是快照，当前只提供CSV反馈回导；浏览器版另提供完整JSON恢复。

## 测试

```bash
python -m unittest discover -s local -p "test_*.py"
node --test tests/browser-api.test.cjs
node --check app.js
node --check browser-api.js
```

`test_ai.py`通过模拟上游返回验证结构与引用校验，**不是**真实DeepSeek连通证明。使用你自己的有效API配置完成一次真实请求后再记录模型效果。

## 开源边界

这是单人本地研究工具，不是云端多人SaaS。没有自动社区爬取、RAG、多Agent自治或内置付费密钥。URL字段仅保留来源，模型不会自动打开网页。有效的证据ID不保证模型理解正确，结果需要人工核验。

`design/`提供可导入Figma的SVG界面稿。在线Figma设计写入因工具额度限制未完成；没有把SVG描述成已完成的交互原型。

预置材料均为合成演示，不能用于声称真实用户需求比例、业务收益或公司采用。产品由AI辅助实现；个人面试应如实说明自己的设计、修改和验收范围。

详见 [演示与验收](docs/DEMO.md)、[隐私与安全](docs/SECURITY.md)。
