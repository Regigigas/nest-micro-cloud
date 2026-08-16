# Nest Micro Cloud

Nest Micro Cloud 是一个基于 NestJS 11、TypeScript、Prisma 7、MySQL、Redis、RabbitMQ 和 Docker Compose 的可复用微服务工程骨架。

> Nest Micro Cloud 不替代 NestJS，只增强 NestJS。

项目采用 Monorepo 管理代码，但四个应用拥有独立入口、独立构建产物、独立 Dockerfile、独立镜像版本和独立容器。更新一个服务不要求停止或重建其他服务。

## 架构

```text
Client
  |
  v
Gateway :3000
  |------------------|------------------|
  v                  v                  v
Auth :3001        User :3002        Example :3003
  |                  |                  |
  |              Prisma/MySQL           |
  +---------------- Redis --------------+
  +-------------- RabbitMQ -------------+
```

- `gateway`：公网入口、JWT 校验、RBAC、限流、服务转发、TraceId 透传。
- `auth-service`：登录、Access Token、Refresh Token。
- `user-service`：用户创建、查询、分页，演示 Prisma、Redis 和 RabbitMQ。
- `example-service`：最小模板服务，可复制为新的业务服务。
- 内部服务在 Docker Compose 中不映射宿主机端口，只能通过内部网络访问。
- 服务地址来自配置，Docker 中使用服务 DNS 名称，不使用固定 IP。

## 项目结构

```text
apps/
  gateway/
  auth-service/
  user-service/
  example-service/
libs/
  common/       # Bootstrap、响应、异常、Guard、Decorator
  config/       # 配置加载与 Joi 启动校验
  contracts/    # DTO、事件、枚举、错误码
  database/     # Prisma Module/Service
  health/       # Terminus 健康检查
  logger/       # Pino 结构化日志
  rabbitmq/     # 发布、消费、重试和死信
  redis/        # Redis 基础方法
  tracing/      # TraceId 上下文与 OpenTelemetry
docker/         # 每个应用的独立多阶段 Dockerfile
prisma/         # User Service Schema 与迁移
scripts/        # 单服务 Docker 操作脚本
```

公共库只包含基础设施和跨服务 Contract，不包含具体业务 Service。

## 环境要求

- Node.js 22 LTS 或更高版本
- pnpm 11（`corepack enable`）
- Docker Engine 与 Docker Compose v2（Docker 运行模式需要）

仓库使用 pnpm 的 hoisted 布局，以兼容 Windows exFAT 工作盘。

## 本地开发

1. 安装依赖并创建配置：

   ```bash
   pnpm install
   cp .env.example .env
   ```

   Windows PowerShell 使用 `Copy-Item .env.example .env`。

2. 修改 `.env` 中两个 JWT Secret。生产环境必须使用独立随机值，不能保留示例值。

3. 启动基础设施并部署数据库迁移：

   ```bash
   docker compose -f docker-compose.infra.yml up -d
   pnpm prisma:deploy
   ```

4. 分别启动需要调试的服务：

   ```bash
   pnpm dev:user
   pnpm dev:auth
   pnpm dev:example
   pnpm dev:gateway
   ```

Gateway 地址为 `http://localhost:3000`，Swagger 为 `http://localhost:3000/docs`。本地模式下每个服务也分别提供 `/docs` 和 `/health`。

## 全 Docker 启动

```bash
docker compose -f docker-compose.infra.yml up -d
docker compose up -d
```

应用和基础设施使用具名网络 `nest-micro-cloud`。首次启动前执行 `pnpm prisma:deploy`。生产环境推荐在 CI/CD 中将迁移作为 user-service 发布前的独立步骤，避免多个副本并发迁移。

## API 使用

创建演示用户：

```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","name":"Example User","password":"ChangeMe123!"}'
```

登录：

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"ChangeMe123!"}'
```

新用户默认角色为 `USER`。`GET /users` 演示 `@Roles(Role.ADMIN, Role.SUPER_ADMIN)`；开发测试时可将用户的 `roles` JSON 更新为 `["ADMIN"]`。真实项目应通过受保护的后台接口管理角色，并根据业务决定是否开放注册接口。

## 配置

应用通过 `@nestjs/config` 读取配置，业务代码不直接访问 `process.env`。`AppConfigModule` 使用 Joi 校验关键变量，缺少数据库 URL、内部服务 URL或 JWT Secret 时会启动失败。

| 变量                                                          | 用途                           |
| ------------------------------------------------------------- | ------------------------------ |
| `NODE_ENV`、`PORT`、`LOG_LEVEL`                               | 运行环境、监听端口、日志级别   |
| `DATABASE_URL`                                                | User Service 的 MySQL 连接     |
| `REDIS_HOST`、`REDIS_PORT`                                    | Redis 连接                     |
| `RABBITMQ_URL`、`RABBITMQ_EXCHANGE`                           | RabbitMQ 连接和 Topic Exchange |
| `JWT_SECRET`、`JWT_EXPIRES_IN`                                | Access Token                   |
| `JWT_REFRESH_SECRET`、`JWT_REFRESH_EXPIRES_IN`                | Refresh Token                  |
| `AUTH_SERVICE_URL`、`USER_SERVICE_URL`、`EXAMPLE_SERVICE_URL` | 内部 HTTP 地址                 |
| `OTEL_ENABLED`、`OTEL_EXPORTER_OTLP_ENDPOINT`                 | OpenTelemetry OTLP 导出        |

配置按 `.env.${NODE_ENV}`、`.env` 的顺序加载。真实 `.env` 已被忽略。

## 响应、异常与验证

正常响应由 `ResponseInterceptor` 包装：

```json
{
  "code": 0,
  "message": "success",
  "data": {},
  "traceId": "7d197bd7-8bf0-4cbc-a662-a87450ce06a2"
}
```

异常由 `GlobalExceptionFilter` 转换为统一结构，生产响应不会泄露调用栈和数据库错误。业务异常使用 `BusinessException` 和集中定义的 `ErrorCode`。

全局 `ValidationPipe` 已启用 `whitelist`、`transform` 和 `forbidNonWhitelisted`。

## 服务间通信

同步查询使用 HTTP。Gateway 和 Auth Service 通过专用 Client 封装请求、超时、错误映射和 `x-trace-id` 透传，Controller 不直接拼 URL。

异步事件使用 RabbitMQ Topic Exchange，事件名集中在 `libs/contracts`，遵循 `domain.action`，例如 `user.created` 和 `example.created`。

`RabbitmqService` 提供：

- Durable exchange/queue 和 Persistent message；
- Publisher Confirm 和手动 ACK；
- TTL retry queue 和 `x-retry-count`；
- 达到最大次数后进入 `${queue}.dlq`；
- 消费端默认预取 10 条，重要业务处理器仍必须保证幂等。

```typescript
await this.eventBus.emit(USER_EVENTS.CREATED, payload);

await this.eventBus.subscribe('notification.user-created', USER_EVENTS.CREATED, async (event) => {
  // 使用 event.userId 实现幂等处理
});
```

## Redis

`RedisService` 通过 DI 提供 `get`、`set`、`del`、`exists`、`expire`、`ttl`、`incr`、`decr` 和 `ping`。User Service 使用 `user:info:{userId}` 并设置 TTL。Redis 只是缓存和临时状态，不是用户数据的唯一存储。

## Prisma 与数据边界

User Service 是当前唯一拥有业务数据表的服务。Auth Service 通过内部 HTTP Contract 获取认证数据，不直接查询用户表。

```bash
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:deploy
pnpm prisma:studio
```

Prisma 7 的 MySQL 运行时使用官方推荐的 `@prisma/adapter-mariadb`。新增服务有独立数据所有权时，应新增独立 Schema/数据库配置，不允许跨服务读取其他服务的数据表。

## 日志、TraceId 与 OpenTelemetry

- Pino 输出 JSON 日志，包含 `service`、`traceId`、级别和消息。
- Authorization、密码和 Token 字段会被脱敏。
- 请求携带 `x-trace-id` 时继续使用；否则生成 UUID 并回写响应头。
- AsyncLocalStorage 保存上下文，内部 HTTP Client 透传相同 TraceId。
- `OTEL_ENABLED=true` 时启用 Node 自动埋点，并通过 OTLP HTTP 导出。

## Health Check 与优雅关闭

每个服务提供 `/health`。所有服务检查 Service、Redis、RabbitMQ；User Service 额外检查 MySQL/Prisma。每个 Dockerfile 都有 `HEALTHCHECK`。

应用启用 Nest shutdown hooks；Prisma、Redis、RabbitMQ Module 会在 `SIGTERM`/`SIGINT` 时关闭连接。

## 独立构建与部署

```bash
pnpm build:gateway
pnpm build:auth
pnpm build:user
pnpm build:example

docker compose build user-service
docker compose up -d --build user-service
docker compose logs -f user-service
docker compose restart user-service
```

也可以使用通用脚本：

```bash
pnpm service:build user-service
pnpm service:up user-service
pnpm service:restart user-service
```

发布单个服务时禁止使用 `docker compose down`。正确的 `docker compose up -d --build user-service` 只替换 User Service，不停止 Gateway、Auth、Example、MySQL、Redis 或 RabbitMQ。

## 独立版本与回滚

Compose 支持 `GATEWAY_VERSION`、`AUTH_SERVICE_VERSION`、`USER_SERVICE_VERSION`、`EXAMPLE_SERVICE_VERSION` 四个独立版本。

```bash
USER_SERVICE_VERSION=1.4.3 docker compose build user-service
USER_SERVICE_VERSION=1.4.3 docker compose up -d --no-deps user-service
```

若 `1.4.3` 出现问题，宿主机或 Registry 中保留 `1.4.2` 镜像时只回滚该服务：

```bash
USER_SERVICE_VERSION=1.4.2 docker compose up -d --no-build --no-deps user-service
```

PowerShell 使用 `$env:USER_SERVICE_VERSION='1.4.2'`。数据库迁移必须向后兼容；破坏性变更应使用 expand/migrate/contract，确保旧版本可回滚。

## 创建新服务

以 `order-service` 为例：

1. 复制 `apps/example-service` 为 `apps/order-service`。
2. 修改类名、Controller 路由、`SERVICE_NAME` 和默认端口。
3. 在 `nest-cli.json` 增加 project 和 `tsconfig.app.json`。
4. 在 `libs/contracts` 增加 DTO、事件和错误码；不要把业务 Service 放入 `libs`。
5. 复制独立 Dockerfile，修改构建脚本、端口和健康检查。
6. 在 `package.json` 增加 `dev:order`、`build:order`、`start:order`。
7. 在 `docker-compose.yml` 增加独立 service、镜像版本和 DNS 配置。
8. 如果拥有数据，创建独立 Prisma Schema/数据库边界和迁移。
9. 增加测试，执行 `pnpm lint && pnpm test && pnpm build:order`。

不要让新服务直接导入 `UserService` 或访问 User Service 数据表；需要用户信息时通过 Contract 和服务 Client 调用。

## CI/CD

`.github/workflows/ci.yml` 提供质量检查和按服务矩阵构建镜像的示例。生产流水线建议增加路径过滤：应用目录变化时只构建该服务；公共 `libs/**` 变化时构建所有受影响服务。镜像通过后只部署对应 Compose/Kubernetes Service。

仓库不要求所有服务使用同一版本。迁移 Kubernetes 时，将 Docker DNS 配置替换为 Kubernetes Service DNS 即可，业务代码不依赖 Compose 私有 API。

## 质量检查

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

项目启用 TypeScript strict、ESLint 9、Prettier 3 和 Jest。四个应用分别输出到 `dist/apps/<service>/main.js`。

## 常见问题

### 容器内为什么不能使用 localhost 连接其他服务？

容器内的 `127.0.0.1` 只代表当前容器。使用 `mysql`、`redis`、`rabbitmq`、`user-service` 等 Docker DNS 名称。

### 为什么内部服务没有 ports？

它们只允许 Gateway 通过内部网络访问。需要直接调试时使用 `pnpm dev:*`。

### 为什么服务启动失败而不是静默降级？

关键配置和声明的基础设施依赖会在启动时校验/连接，避免容器看似正常但无法工作。运行前确认基础设施健康且 `.env` 完整。

### 为什么没有自动执行数据库迁移？

多个副本同时启动时自动迁移会造成竞争。生产环境应由独立 migration job 执行 `pnpm prisma:deploy`。

## v0.1 边界

已实现 NestJS Monorepo、四个独立服务、Prisma/MySQL、Redis、RabbitMQ、JWT、Refresh Token、RBAC、参数校验、统一响应/异常、Pino、TraceId、OpenTelemetry 基础接入、Swagger、Terminus、优雅关闭、独立 Dockerfile/镜像/部署/回滚脚本和 CI 示例。

v0.1 没有实现复杂分布式事务、动态网关、Refresh Token 吊销列表、分布式 Redis 限流、gRPC、完整 Swagger 聚合、Kubernetes Manifest 或生产级密钥管理。这些能力由具体项目按需扩展，不在基础骨架中预埋复杂实现。
