# 河南行销智库

[产品需求 V3.0](docs/河南行销智库-PRD.md) · [技术架构](docs/河南行销智库-技术架构.md) · [P0 数据库设计](docs/P0/数据库设计.md) · [P0 验证记录](docs/P0/验证记录.md)

## P2–P6 阶段交付

[知识管理](docs/P2/README.md) · [资料门户](docs/P3/README.md) · [搜索问答](docs/P4/README.md) · [全景与 Agent](docs/P5/README.md) · [内网部署](docs/P6/README.md) · [验收记录](docs/P6/验证记录.md)

在目标架构的 Docker 主机执行 `mkdir -p artifacts && sh deploy/export.sh artifacts/release`，输出目录须为新目录。离线分发整个目录，包含隐藏文件 .env.example。请放在 Docker 允许挂载的路径下。导出包不含业务卷与密钥。

## 本地体验

[阶段成果与接口说明](docs/P1/README.md) · [验证记录](docs/P1/验证记录.md)

运行 `sh deploy/dev.sh` 后打开 [管理中心](http://127.0.0.1:18080)。本地身份选择允许直接进入任一已启用账号，仅限本机测试。首启空库会建立 4 个示例账号、4 个行业、14 个业务、4 个通用目录和 6 个子目录。重复启动不重置已有内容。此模式不可暴露给内网或公网。

## 默认启动（关闭本地身份）

在仓库根目录执行。需要 Docker Engine、Docker Compose v2 或更高、OpenSSL 和 POSIX shell。首次构建需可访问 Docker 镜像源、npm、Debian 软件源和 PyPI。

```sh
sh deploy/start.sh
curl -fsS http://127.0.0.1:18080/api/health
curl -fsS http://127.0.0.1:18080/api/ready
```

打开 [运行状态页](http://127.0.0.1:18080/status)。如端口占用，执行 `WEB_PORT=18081 sh deploy/start.sh`。启动脚本创建本机随机密钥、构建两个应用镜像、启动数据库、执行迁移并等待四个服务就绪。一次性 migrate 正常退出时状态为 Exited (0)。

- web 提供 Vue 页面及 /api/ 反代，仅绑定本机回环地址。health 检查进程，ready 检查迁移版本及 pgvector，并单独报告 worker 心跳。
- api、worker 共用 Python 镜像，均使用普通数据库角色。worker 每 10 秒报告一次心跳，30 秒无更新视为异常。worker 处理预览、切片、向量补录与孤立资产回收。
- db 使用 PostgreSQL 17 和 pgvector。pgdata 保存数据库，files 挂载到 /data 存储原件与预览。两个卷由 Compose 管理。
- 旧版 [交互原型](prototype/index.html) 独立保留。P1 的管理操作保存在 PostgreSQL，原型仍独立使用浏览器示例数据。

## 验证与维护

```sh
docker compose build api
sh deploy/test.sh
docker compose ps -a
docker compose logs --tail=80 api worker
docker compose stop
docker compose start
```

先构建再测试。测试脚本用随机项目名创建单独的数据库与卷，完成后只清理该测试项目。前端单独开发可在 frontend 执行 `npm ci && npm run dev`，默认将 API 请求代理到本机 18080。执行 `npm run build` 同时做类型检查。

数据库变更在 backend/migrations/versions 新增迁移，更新 API 预期版本并在隔离库回归。已运行过的迁移不再修改。启动时执行 upgrade head。正式升级前需同时备份数据库、原件卷和密钥，验证备份可恢复。不要对业务库执行测试降级或删除卷。

.secrets 仅供本地使用，未纳入版本控制。已有卷须复用原密钥，重建密钥文件不会更新数据库密码。目标内网部署前应准备离线镜像包、受控密钥、HTTPS、OA 和备份策略。当前没有对外发布或接入企业服务。
