# 桌面宠物生成器 — Desktop Pet Generator

上传任意人物/宠物照片，生成专属 2D 桌面宠物。包含云端 AI 生成服务、本地透明窗口播放器、状态机与插件生态。

## 项目结构

```
desktop-pet/
├── server/              # AND-61 后端云端服务 ✅
├── web/                 # AND-62 Web 上传页面 ✅
├── pet-player/          # AND-63 桌面播放器（Windows）✅
├── plugin-sdk/          # AND-65 插件运行时 SDK ✅
├── official-plugins/    # AND-66 官方插件示例 ✅
├── plugin-market/       # AND-67 插件市场前端 ✅
├── docs-tools/          # AND-68 开发者文档与 CLI ✅
├── docs/                # AND-64 架构设计文档 ✅
└── README.md
```

## 模块概览

| Issue | 模块 | 技术栈 | 测试 |
|-------|------|--------|------|
| AND-61 | 后端云端服务 | Node.js/Express + Redis + Bull | 45 tests ✅ |
| AND-62 | Web 上传页面 | React + Vite | build ✅ |
| AND-63 | 桌面播放器 | Python + tkinter + Pillow | — (Windows) |
| AND-64 | 插件架构设计 | Markdown 文档 | — |
| AND-65 | 插件运行时 SDK | TypeScript + vm2 | 18 tests ✅ |
| AND-66 | 官方插件示例 | JavaScript | — |
| AND-67 | 插件市场前端 | React + Vite + TypeScript | — |
| AND-68 | 开发者文档/CLI | Node.js CLI + Markdown | — |

## 快速开始

### 后端服务
```bash
cd server/ && npm install && npm start   # :3000，需 Redis (REDIS_URL)
npm test  # 45 tests
```

### Web 上传页
```bash
cd web/ && npm install && npm run dev    # :5173
npm run build  # JS 158kB / CSS 10kB (gzip)
```

### 桌面播放器（仅 Windows）
```bash
cd pet-player/ && pip install -r requirements.txt && python main.py
```

### 插件 SDK
```bash
cd plugin-sdk/ && npm install && npm run build && npm test  # 18 tests
```

### 插件市场
```bash
cd plugin-market/ && npm install && npm run dev
```

### 开发者 CLI
```bash
cd docs-tools/packages/pet-plugin-cli && npm install && npm link
pet-plugin init my-plugin && pet-plugin pack --sign
```

## 项目状态

全部 9 个子任务完成并恢复代码（AND-60 ~ AND-68）。所有代码已整合到统一仓库。
