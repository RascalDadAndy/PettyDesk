# 桌面宠物 · 插件市场前端

插件市场前端页面，用于在桌面宠物应用内嵌 WebView 中展示、搜索、下载和安装插件。

## 功能

- **市场首页** (`/`)：推荐插件、分类入口、热门下载
- **搜索页** (`/search`)：按名称 / 标签搜索，支持分类筛选
- **插件详情页** (`/plugin/:id`)：插件信息、权限列表、安装按钮
- **安装集成**：调用宿主暴露的 `plugin.installFromUrl(url)`
- **响应式布局**：适配桌面端内嵌 WebView

## 技术栈

- Vite 6 + React 19 + TypeScript
- React Router 7（HashRouter，适配静态文件 / WebView 场景）
- lucide-react 图标

## 快速开始

```bash
npm install
npm run dev
```

开发服务器默认运行在 http://localhost:5173

## 构建

```bash
npm run build
```

产物输出到 `dist/` 目录，可直接作为静态页面嵌入 Electron WebView。

## Mock 后端

本迭代使用 mock 数据。启动独立 mock 元数据服务：

```bash
npm run mock
```

服务地址：http://localhost:3001

接口约定：

```
GET /api/market/plugins?category=&q=
GET /api/market/plugins/:id
```

## 与宿主集成

Electron 主进程需要在 WebView 中注入以下全局对象：

```js
window.plugin = {
  async installFromUrl(url) {
    // 下载 .dpk 并交给 PluginRuntime 安装
    return { success: true, pluginId: 'com.example.xxx' };
  }
};
```

当 `window.plugin.installFromUrl` 不存在时，前端会降级为浏览器环境下的模拟安装，便于独立预览。

## 目录结构

```
src/
  api/market.ts          # 市场 API 封装（支持 mock / 真实后端切换）
  components/            # 可复用组件
  data/plugins.ts        # Mock 插件与分类数据
  hooks/useHostPlugin.ts # 宿主安装接口 hook
  pages/                 # 页面组件
  types/market.ts        # TypeScript 类型
mock-server.ts           # Node.js mock 元数据服务
```

## 配置

- `VITE_USE_MOCK_API=true`：强制使用前端内置 mock 数据（默认在开发环境启用）
- 不配置或 `VITE_USE_MOCK_API=false`：调用 `/api/market/...` 真实后端
