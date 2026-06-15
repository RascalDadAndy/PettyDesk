# 插件开发者工具

## CLI 工具

```bash
cd packages/pet-plugin-cli
npm install
npm link
```

### 命令

```bash
pet-plugin init my-plugin           # 生成插件模板
pet-plugin init my-plugin --typescript  # TypeScript 模板
pet-plugin pack                      # 打包 .dpk
pet-plugin sign --key private.pem    # RSA-SHA256 签名
pet-plugin pack --sign --key private.pem  # 打包并签名
```

## 开发者文档

| 文档 | 内容 |
|------|------|
| [01-quick-start.md](docs/01-quick-start.md) | 5 分钟快速上手 |
| [02-core-concepts.md](docs/02-core-concepts.md) | 生命周期、权限、状态、事件 |
| [03-api-reference.md](docs/03-api-reference.md) | 完整 API 参考 |
| [04-publishing.md](docs/04-publishing.md) | 发布流程 |
| [05-security-best-practices.md](docs/05-security-best-practices.md) | 安全最佳实践 |
