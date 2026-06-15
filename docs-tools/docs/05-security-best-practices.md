# 安全最佳实践

## 1. 最小权限原则

每个插件只申请它真正需要的权限：

```json
{
  "permissions": ["notification", "timer"]
}
```

不要申请 `shell` 或 `filesystem.write` 除非绝对必要。宿主会在安装时展示权限列表给用户确认。

## 2. 密钥管理

- **绝不**在插件代码中硬编码 API Key 或密钥
- 使用 `ctx.storage` 安全存储敏感配置
- 宿主提供加密存储，插件无法读取其他插件的存储

```javascript
// ✅ 正确：通过 storage 存储
await ctx.storage.set('apiKey', userProvidedKey);

// ❌ 错误：硬编码
const API_KEY = 'sk-1234567890abcdef';
```

## 3. 异步编程

所有网络请求、定时器、文件操作都必须是异步的：

```javascript
// ✅ 正确
async function onActivate(ctx) {
  const data = await ctx.network.fetch('https://api.example.com/data');
  await ctx.storage.set('cachedData', data);
}

// ❌ 错误：同步阻塞
function onActivate(ctx) {
  const data = ctx.network.fetchSync('...');  // 不存在此方法
}
```

## 4. 错误处理

每个生命周期钩子都应该有适当的错误处理：

```javascript
async function onActivate(ctx) {
  try {
    const data = await ctx.network.fetch('https://api.example.com/weather');
    ctx.pet.say(`当前温度: ${data.temp}°C`);
  } catch (err) {
    ctx.logger.warn('天气获取失败，使用缓存数据');
    const cached = await ctx.storage.get('lastWeather');
    if (cached) ctx.pet.say(`(上次) 温度: ${cached.temp}°C`);
  }
}
```

## 5. 资源限制

- 定时器间隔不应少于 1 分钟（高频率会消耗电量）
- 网络请求应有超时设置
- 本地存储数据不超过 1MB
- 避免大量同步计算阻塞宿主

## 6. 签名与分发

- 发布插件前使用 `pet-plugin sign` 签名
- 签名基于 `manifest.json` 原始内容 + `index.js`
- 宿主演签失败会拒绝加载

## 7. 隐私考虑

- 不收集用户个人信息
- 网络请求中的数据传输应最小化
- 不在日志中记录敏感信息

## 8. 版本兼容

在 `manifest.json` 中声明兼容的宿主版本范围：

```json
{
  "minHostVersion": "1.0.0",
  "maxHostVersion": "2.0.0"
}
```

超过范围时宿主拒绝加载。
