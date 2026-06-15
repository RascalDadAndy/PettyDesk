# AND-61 后端云端服务

## 技术栈
Node.js/Express + Redis (ioredis) + Bull 队列 + Socket.IO + SSE

## 文件结构（从审查评论中恢复）

```
server/
├── package.json
├── server.js              # 入口，优雅关闭
├── app.js                 # Express 应用配置（CORS 环境变量配置）
├── routes/
│   ├── upload.js          # 照片上传 API（格式/尺寸校验）
│   └── sse.js             # SSE 进度推送（订阅 progressBus）
├── services/
│   ├── progressService.js # 进度推送（向 eventBus emit + Socket.IO 广播）
│   ├── eventBus.js        # 独立 EventEmitter 进度总线
│   ├── redisService.js    # ioredis 客户端，closeRedis()
│   ├── mattingService.js  # 三重兜底抠图：Remove.bg → 阿里云 → rembg
│   ├── animationService.js# AI 动画生成（idle/sleep/alert）
│   └── storageService.js  # 文件存储 + resolveSafe 路径穿越校验
├── models/
│   └── jobModel.js        # 任务状态（Redis JSON，非内存 Map）
├── middleware/
│   ├── uploadValidator.js # 上传校验
│   └── errorHandler.js    # 错误处理
├── workers/
│   └── animationWorker.js # Bull worker 消费动画任务
└── tests/                 # 31 tests, 81%+ 行覆盖率
```

## 关键修复（审查后）

1. **SSE 进度推送** — 引入独立 `eventBus`，progressService 同时向总线 emit 和 Socket.IO 广播
2. **任务状态持久化** — `jobModel` 改为 Redis JSON（`job:{id}` key），移除内存 Map
3. **路径穿越校验** — `storageService.resolveSafe()` 校验 baseDir
4. **测试 mock** — 不再请求真实 remove.bg API
5. **CORS 配置** — 通过 `CORS_ORIGIN` 环境变量

## 启动

```bash
npm install
# 需要 Redis 运行中
npm test        # 31 tests
npm start       # :3000
```

## API

- `POST /api/upload` — 上传照片
- `GET /api/sse/:jobId` — SSE 进度流
- `GET /api/job/:id` — 任务状态
- `GET /api/download/:jobId` — 下载宠物包

## ⚠️ 代码恢复说明

完整源码在 Multica 临时工作区中构建（审查者确认代码位于 `workdir/90ae0c73`），
工作区已过期。需从 Agent 工作区重新提取或重新生成。
