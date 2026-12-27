# P5 知识全景和 Agent 接入

[覆盖矩阵](matrix.png) · [接入页](agent.png)

知识全景按行业和业务查看已发布知识，支持全屏、矩阵钻取、下载排行、趋势和期间明细。引用同一资料时按知识标识去重。当前库存与近 30、90、365 天行为统计分开计算。

接入管理可维护操作指南草稿、发布说明、下载或上传 Skill 包。只读 MCP 入口为 POST /api/mcp，使用独立 Bearer 令牌和 JSON-RPC 工具 search_knowledge。未设令牌时关闭。管理员连接测试仅允许预设 MCP_TEST_URL。企业仓库提交仅检查同步回执，不跟踪异步上架结果。

实现见 frontend/src/Panorama.vue、Agent.vue 和 backend/app/agent.py。真实 MaaS、HiWork 客户端及企业仓库协议仍需联调。
