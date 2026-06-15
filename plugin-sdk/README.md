# AND-65 插件运行时 SDK 与沙箱加载器

## 技术栈
Node.js + TypeScript + vm2（Electron 宿主环境）

## 文件结构（从审查评论中恢复）

```
plugin-sdk/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts           # 统一导出
│   ├── types.ts           # PluginManifest, Permission, PluginContext 等类型
│   ├── runtime.ts         # PluginRuntime：加载、激活、停用、卸载、生命周期事件
│   ├── loader.ts          # .dpk 加载器：ZIP 解压、manifest 校验、签名校验
│   ├── sandbox.ts         # 基于 vm2 的 NodeVM 沙箱执行环境
│   ├── capabilities.ts    # 宿主能力网关：通知/定时/网络/宠物/存储/shell/文件系统
│   ├── manifest.ts        # manifest.json Zod Schema 校验
│   ├── signature.ts       # RSA-SHA256 包签名与校验（基于原始 manifest 字节）
│   └── logger.ts          # 插件隔离日志器
└── tests/
    ├── runtime.test.ts
    ├── loader.test.ts
    ├── sandbox.test.ts
    ├── capabilities.test.ts
    └── signature.test.ts
```

## 能力 API

| API | 权限要求 | 说明 |
|-----|---------|------|
| `ctx.notifications.show()` | notification | 系统通知 |
| `ctx.timer.setInterval()` | timer | 定时/循环任务 |
| `ctx.network.fetch()` | network | HTTP 请求（IPv6 过滤） |
| `ctx.pet.getState()` | pet.state.read | 读取宠物状态 |
| `ctx.pet.setState()` | pet.state.write | 修改宠物状态 |
| `ctx.pet.say()` | pet.state.read | 气泡文字 |
| `ctx.storage.get/set()` | storage | 本地存储 |
| `ctx.fs.read()` | filesystem.read | 只读文件视图 |
| `ctx.fs.write()` | filesystem.write | 只写文件视图 |
| `ctx.shell.exec()` | shell | 外部命令（需显式授权） |

## 安全特性

- **沙箱隔离**：vm2.NodeVM 执行插件代码
- **权限隔离**：filesystem.read/write 分别返回只读/只写视图，无权限抛错
- **签名校验**：基于原始 manifest 字节的 RSA-SHA256 验签
- **网络过滤**：拦截 IPv6（fc00::/7, fd00::/7, fe80::/10, ::1）
- **资源清理**：runtime.deactivate() 调用 capabilities.dispose() 清理定时器

## 启动

```bash
npm install
npm run build   # TypeScript 编译
npm test        # 18 tests pass
```

## ⚠️ 代码恢复说明

完整源码在 Multica 临时工作区中构建，审查通过（2 阻塞项修复后 18/18 tests）。
工作区已过期。需从 Agent 工作区重新提取。
