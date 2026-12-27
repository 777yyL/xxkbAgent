# P6 内网单机部署与恢复

## 安装

离线目录包含 images.tar、SHA256SUMS、architecture.txt、Compose 配置和运维脚本。核对来源及 architecture.txt 与目标 Docker 架构一致。需要 Docker Engine、Compose v2、OpenSSL 和 POSIX shell。预留镜像、原件、预览、索引、临时转换与独立备份空间，50 GB 原件不能按 50 GB 磁盘配置。

在离线目录执行以下命令。已有配置请保留。首次安装前按需编辑 .env。

```sh
test -f .env || cp .env.example .env
sh deploy/offline.sh
curl -fsS http://127.0.0.1:18080/api/ready
docker compose ps -a
```

一次性 migrate 正常退出。首次空库用以下命令建立管理员，替换为已核实的 OA 标识和姓名。已有人员时命令拒绝执行。

```sh
docker compose exec -T api python -m app.bootstrap OA_ID 管理员姓名
```

## 网关与企业服务

- 保持 LOCAL_IDENTITIES=0。仅监听本机 18080，由同机受信 HTTPS 网关代理。网关先移除客户端传入的 X-OA-ID 和 X-Gateway-Key，完成 OA 认证后仅为 POST /api/oa/session 注入人员标识和共享密钥。人员须已启用。禁止直连绕过网关。
- 密钥以独立文件存放在 .secrets/enterprise/，包括 oa_gateway_key、model_key、rerank_key、mcp_token、repository_key。限制文件读取权限，单独保管整个 .secrets 和 .env。勿随包分发。
- MODEL_BASE_URL 包含 /v1，搭配 CHAT_MODEL 和 EMBED_MODEL。可选 RERANK_URL 与 RERANK_MODEL。仅配置已批准处理内部资料的服务。PORTAL_URL 填内网门户地址，MAAS_WEB_URL 填平台入口，MCP_TEST_URL 精确指定允许测试的地址，REPOSITORY_URL 须待回执协议确认后启用。
- 更新配置后执行 docker compose up -d --no-build --pull never --wait。未配置 OA 时正式模式无法登录。禁止将本地示例身份用于内网。

## 备份与恢复

在维护窗口执行，备份会暂停前端、接口和工作进程。数据包不含密钥和有效登录会话。使用同版镜像，在已有本地镜像和配置的主机上恢复至新项目，指定未占用端口。

```sh
sh deploy/backup.sh /backup/henan-001
COMPOSE_PROJECT_NAME=henan-verify WEB_PORT=18199 sh deploy/restore-new.sh /backup/henan-001
curl -fsS http://127.0.0.1:18199/api/ready
```

恢复后核对账号权限、资料数、下载校验值与预览，确认通过后再切换网关。原项目与备份保留至回退窗口结束。切勿在业务库执行 down -v。
