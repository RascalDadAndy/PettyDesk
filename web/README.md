# AND-62 Web 上传页面

## 技术栈
React + Vite，响应式布局（桌面端左侧+右侧，移动端纵向）

## 组件结构（从审查评论中恢复）

```
web/
├── package.json
├── vite.config.js
├── index.html
├── src/
│   ├── App.jsx                       # 主编排：工作流状态机
│   ├── main.jsx
│   ├── components/
│   │   ├── UploadZone.jsx            # 拖拽/点击上传，JPEG/PNG/WebP，10MB
│   │   ├── CropPreview.jsx           # Canvas 裁剪，触控支持
│   │   ├── GenerationProgress.jsx    # 分段动画进度条
│   │   ├── ResultPreview.jsx         # 生成完成展示 + 下载
│   │   └── PetHistory.jsx            # 我的宠物列表（localStorage）
│   ├── services/
│   │   └── api.js                    # API 封装（mock/生产切换）
│   └── hooks/
│       └── useGenerationProgress.js  # 进度订阅 hook
└── public/
```

## 工作流

上传 → 裁剪确认 → 生成进度（分析/抠图/AI生成/打包）→ 完成预览/下载

## 关键修复（审查后 R2）

| # | 问题 | 修复 |
|---|------|------|
| 1 | Blob URL 内存泄漏 | useMemo 管理 blob URL；Base64 持久化历史 |
| 2 | 生成失败无状态回退 | catch 中 setStep('crop') + 错误提示 banner |
| 3 | 裁剪缺触控支持 | onTouchStart/Move/End 映射到 pointer 处理 |
| 4 | revokeObjectURL 不可靠 | objUrlRef 管理清理 |

## 启动

```bash
npm install
npm run dev     # 开发
npm run build   # 生产构建：JS 159kB / CSS 9.2kB (gzip)
```

## ⚠️ 代码恢复说明

完整源码在 Multica 临时工作区中构建（肥大牛马 Codex 在 `dace752d` 工作区），
工作区已过期。需从 Agent 工作区重新提取。
