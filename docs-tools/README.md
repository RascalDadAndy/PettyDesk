# AND-68 插件开发者文档与 CLI 模板

## 交付物

### 1. CLI 工具：@multica/pet-plugin-cli

```
packages/pet-plugin-cli/
├── package.json          # CLI 包配置
├── README.md             # 使用说明
├── bin/
│   └── pet-plugin.js     # CLI 入口
├── src/
│   ├── init.js           # init 命令：生成插件模板（含 sanitizePluginName）
│   ├── pack.js           # pack 命令：打包 .dpk + 签名（含 signature.json）
│   └── sign.js           # sign 命令：RSA-SHA256 签名
└── templates/
    └── basic/
        ├── manifest.json  # 模板 manifest（id 为 {{plugin_id}}）
        ├── index.js       # 模板入口（6 个生命周期钩子）
        └── README.md      # 模板说明
```

**命令**：
```bash
pet-plugin init my-plugin          # 生成模板项目
pet-plugin init my-plugin --typescript  # TypeScript 模板
pet-plugin pack                    # 打包为 .dpk
pet-plugin pack --sign             # 打包并签名
pet-plugin sign --key private.pem  # 单独签名
```

### 2. 开发者文档

```
docs/plugin-dev/
├── README.md                      # 文档索引
├── 01-quick-start.md              # 5 分钟快速上手
├── 02-core-concepts.md            # 生命周期、权限、状态、事件
├── 03-api-reference.md            # 完整 API 参考
├── 04-publishing.md               # 发布流程
└── 05-security-best-practices.md  # 安全最佳实践
```

**文档覆盖**：
- PluginContext / PetAPI / TimerAPI / NotificationAPI / NetworkAPI
- PluginStorage / ShellAPI / FileSystemAPI
- 生命周期钩子、权限模型、沙箱限制
- 注册账号 → 提交审核 → 版本管理

### 3. 示例插件

```
plugins/weather-reminder/
├── manifest.json  （含 pet.state.read + pet.state.write）
├── index.js
└── README.md
```

## 关键修复（3 轮审查）

| 轮次 | 修复 |
|------|------|
| R1 | 模板 manifest ID 避免重复命名空间；pack 含 signature.json |
| R2 | weather-reminder 补充 pet.state.write 权限 |
| R3 | 全部 30 个文件在 ff2e49e2 工作区确认存在 |

## ⚠️ 代码恢复说明

完整源码（30 个文件）在 Multica 临时工作区中，审查者在 `ff2e49e2` 工作区确认。
需从 Agent 工作区重新提取。
