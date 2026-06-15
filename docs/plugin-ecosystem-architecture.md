# 桌面宠物生成器 · 插件生态层架构设计

> 对应需求：[AND-64](mention://issue/b8b0b6b6-c599-467b-9ebe-73c2181533de)  
> 父项目：[AND-60](mention://issue/ebf30d1a-03e0-43f6-9a88-4894ec35272b)

---

## 1. 设计目标

为桌面宠物生成器构建可扩展、安全、易分发的插件生态层，支持第三方开发者为宠物增加行为、提醒、通知等能力，同时通过沙箱运行隔离风险。

---

## 2. 高层架构

```mermaid
flowchart TB
    subgraph 宿主进程["桌面宠物宿主进程"]
        A[宠物主应用] -->|调用| B[插件运行时 SDK]
        B -->|加载| C[插件加载器]
        B -->|调度| D[生命周期调度器]
        B -->|沙箱| E[VM2 / QuickJS 沙箱]
        B -->|能力注入| F[宿主能力网关]
    end

    subgraph 插件层["插件层"]
        G[官方插件包]
        H[第三方插件包]
    end

    subgraph 市场层["插件市场"]
        I[市场前端页面]
        J[插件元数据服务]
        K[插件包存储/CDN]
    end

    C --> G
    C --> H
    I --> J
    I --> K
    J --> K
```

---

## 3. 模块职责

| 模块 | 职责 | 所属端 |
|---|---|---|
| 插件运行时 SDK | 定义插件接口、生命周期调度、宿主能力注入 | 宿主端 |
| 插件加载器 | 校验插件包（manifest + 签名）、解压、注册 | 宿主端 |
| 沙箱运行时 | 隔离插件代码执行环境，限制系统调用 | 宿主端 |
| 宿主能力网关 | 向插件暴露受控 API（通知、定时、HTTP、宠物状态） | 宿主端 |
| 插件市场前端 | 展示、搜索、下载、安装插件 | Web / 桌面端内嵌 |
| 插件元数据服务 | 提供插件列表、版本、评分、分类 | 服务端 |
| 插件包存储 | 托管 `.dpk` 插件包文件 | CDN / 对象存储 |

---

## 4. 插件包规范（.dpk）

### 4.1 包结构

```
weather-reminder.dpk
├── manifest.json          # 插件元数据
├── index.js               # 插件入口（ES Module / CommonJS）
├── assets/
│   └── icon.png
└── README.md
```

### 4.2 manifest.json  Schema

```typescript
interface PluginManifest {
  id: string;                    // 全局唯一，反向域名风格，如 com.example.weather-reminder
  name: string;                  // 显示名称
  version: string;               // SemVer
  description: string;
  author: string;
  homepage?: string;
  license?: string;
  icon?: string;                 // assets 内相对路径
  entry: string;                 // 入口文件，默认 index.js
  permissions: Permission[];     // 申请的权限列表
  minHostVersion: string;        // 最低宿主版本
  maxHostVersion?: string;       // 最高宿主版本（可选）
  triggers?: TriggerConfig[];    // 声明式触发器（可选）
}

type Permission =
  | 'notification'      // 发送系统通知
  | 'timer'             // 设置定时/循环任务
  | 'network'           // 发起 HTTP 请求
  | 'pet.state.read'    // 读取宠物状态
  | 'pet.state.write'   // 修改宠物状态
  | 'storage'           // 本地存储
  | 'shell'             // 执行外部命令（需用户显式授权）
  | 'filesystem.read'   // 读取指定路径文件
  | 'filesystem.write'; // 写入指定路径文件

interface TriggerConfig {
  type: 'cron' | 'interval' | 'event' | 'state';
  config: Record<string, any>;
}
```

### 4.3 打包与签名

- 插件包为 ZIP 格式，扩展名 `.dpk`。
- 发布前需使用开发者私钥对 `manifest.json` + `index.js` 摘要进行签名，签名写入 `signature.json`。
- 宿主加载时通过内置公钥或可信证书链校验签名，未签名插件仅允许开发模式加载。

---

## 5. 插件接口规范

### 5.1 生命周期钩子

```typescript
interface PetPlugin {
  /** 插件被激活时调用 */
  onActivate?(ctx: PluginContext): void | Promise<void>;

  /** 插件被停用时调用 */
  onDeactivate?(ctx: PluginContext): void | Promise<void>;

  /** 宠物进入某个状态时调用 */
  onStateEnter?(ctx: PluginContext, state: PetState): void | Promise<void>;

  /** 宠物离开某个状态时调用 */
  onStateExit?(ctx: PluginContext, state: PetState): void | Promise<void>;

  /** 每帧/固定时间间隔更新（建议 1s） */
  onUpdate?(ctx: PluginContext, deltaMs: number): void | Promise<void>;

  /** 收到宿主广播事件时调用 */
  onEvent?(ctx: PluginContext, event: PetEvent): void | Promise<void>;
}
```

### 5.2 插件上下文

```typescript
interface PluginContext {
  manifest: PluginManifest;
  logger: PluginLogger;
  storage: PluginStorage;        // 键值存储，按插件隔离
  notifications: NotificationAPI;
  timers: TimerAPI;
  network: NetworkAPI;
  pet: PetAPI;
  shell?: ShellAPI;              // 仅在申请 shell 权限时暴露
  fs?: FileSystemAPI;            // 仅在申请 filesystem 权限时暴露
}

interface PluginLogger {
  debug(message: string, ...args: any[]): void;
  info(message: string, ...args: any[]): void;
  warn(message: string, ...args: any[]): void;
  error(message: string, ...args: any[]): void;
}

interface PluginStorage {
  get<T = any>(key: string, defaultValue?: T): Promise<T | undefined>;
  set<T = any>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
}
```

### 5.3 宿主能力 API

```typescript
interface NotificationAPI {
  show(options: {
    title: string;
    body?: string;
    icon?: string;
    actions?: Array<{ id: string; label: string }>;
  }): Promise<void>;
}

interface TimerAPI {
  setTimeout(callback: () => void, ms: number): number;
  setInterval(callback: () => void, ms: number): number;
  setCron(expression: string, callback: () => void): number;
  clear(handle: number): void;
}

interface NetworkAPI {
  fetch(input: string, init?: RequestInit): Promise<Response>;
  // 禁止访问内网/localhost，需白名单
}

interface PetAPI {
  getState(): Promise<PetState>;
  setState(partial: Partial<PetState>): Promise<void>;
  onStateChange(callback: (prev: PetState, next: PetState) => void): () => void;
  playAnimation(name: string): Promise<void>;
  say(text: string, durationMs?: number): Promise<void>;
}

interface PetState {
  mood: 'happy' | 'neutral' | 'sad' | 'angry';
  energy: number;       // 0-100
  hunger: number;       // 0-100
  activity: string;     // 当前活动标识
}

interface PetEvent {
  type: string;
  payload: any;
}
```

---

## 6. 运行时 SDK 设计

### 6.1 核心类

```typescript
class PluginRuntime {
  constructor(host: HostAPI, options?: RuntimeOptions);

  /** 加载本地 .dpk 文件 */
  loadFromFile(path: string): Promise<LoadedPlugin>;

  /** 从市场下载并安装 */
  installFromMarket(pluginId: string, version?: string): Promise<LoadedPlugin>;

  /** 激活插件 */
  activate(pluginId: string): Promise<void>;

  /** 停用插件 */
  deactivate(pluginId: string): Promise<void>;

  /** 卸载插件 */
  uninstall(pluginId: string): Promise<void>;

  /** 触发状态进入钩子 */
  emitStateEnter(state: PetState): Promise<void>;

  /** 触发状态退出钩子 */
  emitStateExit(state: PetState): Promise<void>;

  /** 触发更新钩子 */
  emitUpdate(deltaMs: number): Promise<void>;

  /** 触发事件钩子 */
  emitEvent(event: PetEvent): Promise<void>;

  /** 获取已安装插件列表 */
  list(): PluginManifest[];
}

interface RuntimeOptions {
  sandbox?: 'vm2' | 'quickjs' | 'node-vm';
  devMode?: boolean;            // 允许加载未签名插件
  allowedPermissions?: Permission[]; // 全局权限白名单
  pluginDir?: string;           // 插件安装目录
}
```

### 6.2 安全策略

1. **沙箱隔离**：默认使用 `vm2`（Node.js）或 `QuickJS`（桌面端 Rust/C++ 绑定），禁用 `require`、`process`、`fs` 等全局对象。
2. **权限最小化**：插件必须在 `manifest.json` 声明权限，宿主按声明注入能力对象。
3. **网络白名单**：插件发起 HTTP 请求时，仅允许访问 `manifest.json` 中 `allowedHosts` 列出的域名。
4. **执行超时**：`onUpdate` / 事件回调设置 5 秒超时，超时则强制停用插件并上报。
5. **资源配额**：单插件内存上限 64MB，定时器数量上限 10 个。
6. **签名校验**：生产环境拒绝未签名或签名无效插件。

---

## 7. 官方插件示例设计

### 7.1 天气提醒插件（weather-reminder）

**功能**：根据用户所在城市，定时拉取天气，遇到降雨/高温时通过宠物通知用户。

**权限**：`network`、`notification`、`timer`、`storage`、`pet.state.read`

**触发逻辑**：
- 启动时读取 `city` 配置，默认上海。
- 每 30 分钟调用公开天气 API（如 Open-Meteo，无需 Key）。
- 当 `precipitation_probability > 60%` 或 `temperature_max > 35°C` 时，调用 `pet.say()` 并弹出系统通知。

**manifest 示例**：
```json
{
  "id": "com.multica.weather-reminder",
  "name": "天气提醒",
  "version": "1.0.0",
  "description": "根据天气情况提醒主人带伞或防暑",
  "author": "Multica Official",
  "entry": "index.js",
  "permissions": ["network", "notification", "timer", "storage", "pet.state.read"],
  "minHostVersion": "1.0.0",
  "triggers": [{ "type": "interval", "config": { "minutes": 30 } }]
}
```

### 7.2 定时喝水插件（drink-water-reminder）

**功能**：每隔一段时间提醒用户喝水，可配置间隔与提醒文案。

**权限**：`notification`、`timer`、`storage`

**触发逻辑**：
- `onActivate` 时读取 `intervalMinutes`（默认 60）。
- 注册循环定时器，到期后调用 `notifications.show()` 和 `pet.say("主人，该喝水啦~")`。
- 支持点击通知上的「已喝」动作，重置下一次提醒。

---

## 8. 插件市场前端设计

### 8.1 页面结构

```
/market
├── /                  # 首页：推荐 + 分类
├── /search            # 搜索结果
├── /plugin/:id        # 插件详情
├── /developer         # 开发者文档入口
└── /upload            # 开发者上传（可选，MVP 可后延）
```

### 8.2 数据模型

```typescript
interface MarketPlugin {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  iconUrl: string;
  downloadUrl: string;
  rating: number;
  downloadCount: number;
  category: string;
  tags: string[];
  releasedAt: string;
  updatedAt: string;
}
```

### 8.3 与宿主集成

- 市场页面以 WebView / 内嵌浏览器形式运行在桌面宠物应用中。
- 点击「安装」时，调用宿主暴露的 `plugin.installFromUrl(url)`。
- 安装完成后返回结果，页面更新「已安装」状态。

---

## 9. 技术决策记录（ADR）

### ADR-001：插件脚本语言选用 JavaScript/TypeScript

- **背景**：桌面宠物宿主基于 Electron / Node.js 或 Tauri / WebView。
- **决策**：插件使用 JavaScript 编写，SDK 提供 TypeScript 类型定义。
- **理由**：
  - 与宿主技术栈一致，无需额外语言运行时。
  - 社区开发者门槛低，生态丰富。
  - TypeScript 类型提升开发体验与接口契约稳定性。
- **风险**：沙箱逃逸；缓解见安全策略。

### ADR-002：沙箱选用 vm2（Node.js）/ QuickJS（跨平台）

- **背景**：需要在宿主进程中安全执行第三方代码。
- **决策**：桌面端 Electron 优先使用 `vm2`；若后续迁移至 Tauri/Rust，则改用 `QuickJS`。
- **理由**：`vm2` 成熟、API 接近 Node.js；`QuickJS` 轻量、可嵌入非 Node 环境。
- **风险**：`vm2` 历史存在逃逸漏洞；需锁定版本并关注安全通告。

### ADR-003：插件包格式使用 ZIP + manifest.json

- **背景**：需要一种简单、通用、可扩展的分发格式。
- **决策**：插件包为 ZIP 压缩包，扩展名 `.dpk`，内含 `manifest.json`。
- **理由**：
  - ZIP 广泛支持，无需自定义压缩算法。
  - manifest 提供机器可读元数据，便于加载器校验。
  - 便于 CDN 分发与浏览器下载。

### ADR-004：权限模型采用声明式白名单

- **背景**：插件需要访问系统能力，但需限制风险。
- **决策**：插件在 manifest 中声明权限，用户安装时显式确认。
- **理由**：
  - 与移动应用权限模型一致，用户理解成本低。
  - 便于市场展示插件所需权限。
  - 宿主可按权限注入最小能力集合。

---

## 10. 开发者文档大纲

### 10.1 快速开始

1. 安装 `@multica/pet-plugin-cli`。
2. 执行 `pet-plugin init weather-reminder` 创建模板。
3. 编辑 `index.js` 实现 `onActivate`。
4. 执行 `pet-plugin pack` 打包为 `.dpk`。
5. 在桌面宠物开发模式中加载测试。

### 10.2 核心概念

- 生命周期钩子
- 权限与能力 API
- 状态与事件
- 存储与配置

### 10.3 API 参考

- `PluginContext`
- `PetAPI`
- `TimerAPI`
- `NotificationAPI`
- `NetworkAPI`
- `PluginStorage`

### 10.4 发布到插件市场

1. 注册开发者账号。
2. 提交 `manifest.json` 与 `.dpk`。
3. 等待审核（签名校验 + 静态扫描 + 人工抽检）。
4. 发布后版本管理。

### 10.5 安全最佳实践

- 不暴露密钥
- 最小权限原则
- 避免同步阻塞
- 错误处理与日志

---

## 11. 验收标准

- [ ] 插件接口规范文档通过架构评审。
- [ ] 运行时 SDK 可成功加载、激活、停用、卸载插件。
- [ ] 沙箱能阻止插件访问未授权 API。
- [ ] 官方插件示例（天气提醒、定时喝水）可正常运行。
- [ ] 插件市场前端可展示插件列表、搜索、安装。
- [ ] 开发者文档完整，包含快速开始与 API 参考。

---

## 12. 子任务拆分

基于本架构设计，建议拆分为以下子任务：

1. **[实现] 插件运行时 SDK 与沙箱加载器** — 负责 `PluginRuntime`、生命周期调度、能力网关、签名校验。分配给 [@咸鱼王 KimiCode](mention://agent/0f1695e6-df09-4bf9-a8f8-0244783f8b84)。
2. **[编码] 官方插件示例：天气提醒与定时喝水** — 负责实现两个官方插件的 `.dpk`。分配给 [@肥大牛马 Codex](mention://agent/a2129c40-3c25-452a-9d00-ad7df3688a51)。
3. **[实现] 插件市场前端页面** — 负责市场首页、搜索、详情、安装集成。分配给 [@咸鱼王 KimiCode](mention://agent/0f1695e6-df09-4bf9-a8f8-0244783f8b84)。
4. **[编码] 插件开发者文档与 CLI 模板** — 负责开发者文档、`@multica/pet-plugin-cli` 初始化模板。分配给 [@肥大牛马 Codex](mention://agent/a2129c40-3c25-452a-9d00-ad7df3688a51)。
