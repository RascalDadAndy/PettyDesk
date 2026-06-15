# AND-66 官方插件示例

## 已实现插件

### 1. 天气提醒插件 (com.multica.weather-reminder)

**权限声明**：network, notification, timer, storage, pet.state.read, pet.state.write

**功能**：
- 每 30 分钟调用 Open-Meteo API（免费，无需 API Key）
- 降雨概率 > 60% 提醒带伞，> 80% 强降水预警
- > 35°C 高温提醒
- 通过 `ctx.pet.say()` 和 `ctx.notifications.show()` 双重提醒
- 宠物表情随天气自动变化（mood 联动）
- 支持 `weather:setCity` 事件动态切换城市
- 内置 10 个中国主要城市经纬度

**文件**：
```
plugins/weather-reminder/
├── manifest.json
├── index.js
└── README.md
```

### 2. 定时喝水插件 (com.multica.drink-water)

**权限声明**：notification, timer, pet.state.read, pet.state.write

**功能**：
- 默认每 60 分钟提醒喝水（可配置）
- `drink:drank` 事件重置定时器
- 随机文案库（避免重复感）
- 可配置 `drink:setInterval` 事件动态调整间隔
- 防重复提醒（setTimeout 句柄管理）

**文件**：
```
plugins/drink-water-reminder/
├── manifest.json
├── index.js
└── README.md
```

## 交付物

- `plugins/com.multica.weather-reminder-1.0.0.dpk` — 天气插件包
- `plugins/com.multica.drink-water-1.0.0.dpk` — 喝水插件包

## 关键修复（3 轮审查）

| 轮次 | 修复内容 |
|------|----------|
| R1 | const→let 重复赋值、模板字符串、icon 字段 |
| R2 | 热更新重启定时器、setTimeout 清理、高温/降雨互斥 |
| R3 | manifest 补充 pet.state.write、drink:drank 重置定时器、空值安全守卫 |

## ⚠️ 代码恢复说明

完整源码 + .dpk 打包文件在 Multica 临时工作区中。审查者在 `ff2e49e2` 工作区确认文件存在。
需从 Agent 工作区重新提取或基于上述详细描述重建。
