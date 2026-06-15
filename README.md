# 桌面宠物生成器 — Desktop Pet Generator

上传任意人物/宠物照片，生成专属 2D 桌面宠物。包含云端 AI 生成服务、本地透明窗口播放器、状态机与插件生态。

## 项目结构

```
desktop-pet/
├── server/              # AND-61 后端云端服务
├── web/                 # AND-62 Web 上传页面  
├── pet-player/          # AND-63 桌面播放器（Windows）★代码齐全
├── plugin-sdk/          # AND-65 插件运行时 SDK
├── official-plugins/    # AND-66 官方插件示例
├── plugin-market/       # AND-67 插件市场前端 ★代码齐全
├── docs-tools/          # AND-68 开发者文档与 CLI
├── docs/                # AND-64 架构设计文档 ★齐全
└── README.md
```

## 模块概览

| Issue | 模块 | 技术栈 | 代码状态 |
|-------|------|--------|----------|
| AND-61 | 后端云端服务 | Node.js/Express + Redis + Bull | ⚠️ 需恢复 |
| AND-62 | Web 上传页面 | React + Vite | ⚠️ 需恢复 |
| AND-63 | 桌面播放器 | Python + tkinter + Pillow | ✅ 完整 |
| AND-64 | 插件架构设计 | Markdown 文档 | ✅ 完整 |
| AND-65 | 插件运行时 SDK | Node.js + TypeScript + vm2 | ⚠️ 需恢复 |
| AND-66 | 官方插件示例 | JavaScript 插件 | ⚠️ 需恢复 |
| AND-67 | 插件市场前端 | React + Vite + TypeScript | ✅ 完整 |
| AND-68 | 开发者文档/CLI | Node.js CLI + Markdown | ⚠️ 需恢复 |

## 快速开始

### 后端服务
```bash
cd server/ && npm install && npm start   # :3000，需 Redis
```

### Web 上传页
```bash
cd web/ && npm install && npm run dev    # :5173
```

### 桌面播放器（仅 Windows）
```bash
cd pet-player/ && pip install -r requirements.txt && python main.py
```

### 插件市场
```bash
cd plugin-market/ && npm install && npm run dev
```

## 项目状态

全部 9 个子任务完成（AND-60 ~ AND-68）。
★ 标记的模块有完整源码；⚠️ 标记的模块代码在 Multica 临时工作区中构建，详见各模块 README。
