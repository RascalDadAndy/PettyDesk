/**
 * Drink Water Reminder Plugin
 * 
 * Reminds you to drink water every 60 minutes (configurable).
 * Responds to drink:drank event to reset the timer.
 * Uses random messages from a pool for variety.
 */

const DEFAULT_INTERVAL_MINUTES = 60;
const MIN_INTERVAL_MINUTES = 5;

// Random message pool for variety
const MESSAGES = [
  '💧 该喝水啦！保持水分对健康很重要哦~',
  '🥤 喝水时间到！每天8杯水，健康每一天！',
  '💦 主人，记得喝水！我已经帮你记着了~',
  '🧊 来杯水吧！补充水分让你更有精神！',
  '🚰 水是生命之源，快喝一杯吧！',
  '💧 定时提醒：该喝水了！不要等到口渴才喝哦~',
  '🥛 喝点水，休息一下眼睛，对身体好！',
  '💙 别忘了喝水！你的宠物在关心你呢~',
  '🌊 水流涓涓，健康绵绵。喝杯水吧！',
  '💎 晶莹剔透的水，等你来喝！',
];

// Interactive messages when user confirms drinking
const CONFIRMATION_MESSAGES = [
  '👍 太棒了！继续保持！',
  '🌟 真棒！水分充足心情好~',
  '😊 好的主人，我已经记下了！',
  '💪 健康加分！下次我还会提醒你的~',
  '🎉 又喝了一杯！离健康更近一步！',
];

let ctx = null;
let reminderTimer = null;
let intervalMinutes = DEFAULT_INTERVAL_MINUTES;

/**
 * Get a random message from the pool.
 */
function randomMessage(pool) {
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}

/**
 * Send a drink water reminder.
 */
async function sendReminder() {
  const message = randomMessage(MESSAGES);
  ctx.pet.say(message);
  ctx.pet.setMood('thirsty');
  
  await ctx.notifications.show('喝水提醒', message, { urgency: 'normal' });
  
  // Count reminder
  const count = (await ctx.storage.get('reminderCount')) || 0;
  await ctx.storage.set('reminderCount', count + 1);
  
  ctx.logger.info(`喝水提醒 #${count + 1} 已发送`);
}

/**
 * Reset the timer (called when user drinks water).
 */
function resetTimer() {
  if (reminderTimer !== null) {
    ctx.timer.clearTimeout(reminderTimer);
    reminderTimer = null;
  }
  
  const ms = intervalMinutes * 60 * 1000;
  reminderTimer = ctx.timer.setTimeout(() => {
    sendReminder();
    // After first reminder, switch to interval mode
    reminderTimer = ctx.timer.setInterval(sendReminder, ms);
  }, ms);
}

/**
 * Handle drink:drank event - user confirmed they drank water.
 */
async function onDrank() {
  ctx.logger.info('用户已喝水');
  
  const confirmation = randomMessage(CONFIRMATION_MESSAGES);
  ctx.pet.say(confirmation);
  ctx.pet.setMood('happy');
  
  // Reset the timer
  resetTimer();
  
  // Track total water intake
  const total = (await ctx.storage.get('totalDrinks')) || 0;
  await ctx.storage.set('totalDrinks', total + 1);
}

/**
 * Handle drink:setInterval event - dynamic interval change.
 */
async function onSetInterval(payload) {
  const minutes = (payload && typeof payload.minutes === 'number') ? payload.minutes : null;
  
  if (minutes && minutes >= MIN_INTERVAL_MINUTES && minutes <= 480) {
    intervalMinutes = minutes;
    ctx.logger.info(`提醒间隔已更新为 ${minutes} 分钟`);
    await ctx.storage.set('intervalMinutes', intervalMinutes);
    
    // Reset timer with new interval
    resetTimer();
    
    ctx.pet.say(`⏰ 喝水提醒间隔已设置为${minutes}分钟`);
  } else {
    ctx.logger.warn(`无效的间隔时间: ${minutes} (有效范围: ${MIN_INTERVAL_MINUTES}-480分钟)`);
  }
}

/**
 * Plugin activate: start reminder timer.
 */
async function onActivate(pluginCtx) {
  ctx = pluginCtx;
  ctx.logger.info('喝水提醒插件已激活');
  
  // Restore saved interval
  const savedInterval = await ctx.storage.get('intervalMinutes');
  if (savedInterval && typeof savedInterval === 'number') {
    intervalMinutes = savedInterval;
  }
  
  // Restore counts
  const totalDrinks = (await ctx.storage.get('totalDrinks')) || 0;
  const reminderCount = (await ctx.storage.get('reminderCount')) || 0;
  
  ctx.logger.info(`当前设置: ${intervalMinutes}分钟间隔 | 总喝水次数: ${totalDrinks} | 总提醒次数: ${reminderCount}`);
  
  // Start the timer
  resetTimer();
}

/**
 * Plugin deactivate: clean up timers.
 */
function onDeactivate() {
  if (reminderTimer !== null) {
    ctx.timer.clearTimeout(reminderTimer);
    reminderTimer = null;
  }
  ctx.logger.info('喝水提醒插件已停用');
}

/**
 * Handle generic events from the host.
 */
async function onEvent(event, payload) {
  ctx.logger.debug(`收到事件: ${event}`, payload);
  
  if (event === 'drink:drank') {
    await onDrank();
  } else if (event === 'drink:setInterval') {
    await onSetInterval(payload);
  }
}

module.exports = {
  onActivate,
  onDeactivate,
  onEvent,
};
