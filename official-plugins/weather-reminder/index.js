/**
 * Weather Reminder Plugin
 * 
 * Checks weather every 30 minutes using the free Open-Meteo API.
 * Sends notifications for rain (>60% umbrella, >80% heavy rain) and heat (>35°C).
 * Syncs pet mood with weather conditions.
 */

// 10 Chinese cities with coordinates
const CITIES = {
  'beijing':     { name: '北京', lat: 39.9042, lon: 116.4074 },
  'shanghai':    { name: '上海', lat: 31.2304, lon: 121.4737 },
  'guangzhou':   { name: '广州', lat: 23.1291, lon: 113.2644 },
  'shenzhen':    { name: '深圳', lat: 22.5431, lon: 114.0579 },
  'chengdu':     { name: '成都', lat: 30.5728, lon: 104.0668 },
  'hangzhou':    { name: '杭州', lat: 30.2741, lon: 120.1551 },
  'wuhan':       { name: '武汉', lat: 30.5928, lon: 114.3055 },
  'xian':        { name: '西安', lat: 34.3416, lon: 108.9398 },
  'nanjing':     { name: '南京', lat: 32.0603, lon: 118.7969 },
  'chongqing':   { name: '重庆', lat: 29.4316, lon: 106.9123 },
};

const DEFAULT_CITY = 'beijing';
const CHECK_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes

let ctx = null;
let checkTimer = null;
let currentCity = DEFAULT_CITY;

/**
 * Fetch weather data from Open-Meteo API (free, no API key required).
 */
async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m&timezone=auto`;
  
  try {
    const response = await ctx.network.get(url);
    if (!response.ok) {
      ctx.logger.warn(`Weather API returned status ${response.status}`);
      return null;
    }
    return await response.json();
  } catch (err) {
    ctx.logger.error('Failed to fetch weather:', err.message);
    return null;
  }
}

/**
 * Get weather description from WMO weather code.
 */
function getWeatherDescription(code) {
  if (code === 0) return '晴天';
  if (code <= 3) return '多云';
  if (code <= 48) return '雾/霾';
  if (code <= 57) return '毛毛雨';
  if (code <= 67) return '雨';
  if (code <= 77) return '雪';
  if (code <= 82) return '阵雨';
  if (code <= 86) return '阵雪';
  if (code >= 95) return '雷暴';
  return '未知';
}

/**
 * Map weather to pet mood.
 */
function weatherToMood(code, temp, precipProb) {
  if (precipProb > 80) return 'worried';
  if (precipProb > 60) return 'concerned';
  if (temp > 35) return 'hot';
  if (temp < 0) return 'cold';
  if (code === 0) return 'happy';
  if (code <= 3) return 'neutral';
  return 'thoughtful';
}

/**
 * Check weather and send notifications.
 */
async function checkWeather() {
  const city = CITIES[currentCity];
  if (!city) {
    ctx.logger.warn(`Unknown city: ${currentCity}`);
    return;
  }

  const weatherData = await fetchWeather(city.lat, city.lon);
  if (!weatherData || !weatherData.current) {
    return;
  }

  const { temperature_2m: temp, precipitation_probability: precipProb, weather_code: code } = weatherData.current;

  ctx.logger.info(`${city.name}天气: ${temp}°C, 降水概率${precipProb}%, 天气代码${code}`);

  // Rain alerts
  if (precipProb > 80) {
    const message = `⚠️ ${city.name}强降雨预警！降水概率${precipProb}%，记得带伞！`;
    ctx.pet.say(message);
    await ctx.notifications.show('强降雨预警', message, { urgency: 'critical' });
  } else if (precipProb > 60) {
    const message = `🌧️ ${city.name}可能下雨，降水概率${precipProb}%，建议带伞。`;
    ctx.pet.say(message);
    await ctx.notifications.show('降雨提醒', message, { urgency: 'normal' });
  }

  // Heat alert
  if (temp > 35) {
    const message = `🔥 ${city.name}高温预警！当前温度${temp}°C，注意防暑降温！`;
    ctx.pet.say(message);
    await ctx.notifications.show('高温预警', message, { urgency: 'critical' });
  }

  // Sync pet mood
  const mood = weatherToMood(code, temp, precipProb);
  ctx.pet.setMood(mood);

  // Store last check
  await ctx.storage.set('lastWeatherCheck', {
    city: currentCity,
    temp,
    precipProb,
    weatherCode: code,
    description: getWeatherDescription(code),
    timestamp: Date.now(),
  });
}

/**
 * Handle weather:setCity event.
 */
async function onSetCity(payload) {
  const cityKey = (payload && payload.city) ? payload.city.toLowerCase() : null;
  if (cityKey && CITIES[cityKey]) {
    currentCity = cityKey;
    ctx.logger.info(`城市已切换至: ${CITIES[cityKey].name}`);
    await ctx.storage.set('city', currentCity);
    // Immediately check weather for new city
    await checkWeather();
  } else {
    ctx.logger.warn(`无效的城市: ${payload && payload.city}`);
  }
}

/**
 * Plugin activate: start weather checking.
 */
async function onActivate(pluginCtx) {
  ctx = pluginCtx;
  ctx.logger.info('天气提醒插件已激活');

  // Restore saved city
  const savedCity = await ctx.storage.get('city');
  if (savedCity && CITIES[savedCity]) {
    currentCity = savedCity;
  }
  ctx.logger.info(`当前城市: ${CITIES[currentCity].name}`);

  // Initial check
  await checkWeather();

  // Set up periodic checking
  checkTimer = ctx.timer.setInterval(checkWeather, CHECK_INTERVAL_MS);
}

/**
 * Plugin deactivate: clean up timers.
 */
function onDeactivate() {
  if (checkTimer !== null) {
    ctx.timer.clearInterval(checkTimer);
    checkTimer = null;
  }
  ctx.logger.info('天气提醒插件已停用');
}

/**
 * Handle generic events from the host.
 */
async function onEvent(event, payload) {
  ctx.logger.debug(`收到事件: ${event}`, payload);
  
  if (event === 'weather:setCity') {
    await onSetCity(payload);
  }
}

module.exports = {
  onActivate,
  onDeactivate,
  onEvent,
};
