/**
 * {{plugin_name_display}} Plugin
 *
 * A Desktop Pet Generator plugin.
 * 
 * Lifecycle hooks (all optional):
 *   onActivate(ctx)    - Called when plugin is activated
 *   onDeactivate()     - Called when plugin is deactivated
 *   onEvent(event, payload) - Called for subscribed events
 *   onConfigChange(config)  - Called when plugin config changes
 *   onPetStateChange(state) - Called when pet state changes
 *   onUninstall()      - Called before plugin is removed
 */

let ctx = null;

/**
 * Called when the plugin is activated.
 * @param {import('@multica/plugin-sdk').PluginContext} pluginCtx
 */
async function onActivate(pluginCtx) {
  ctx = pluginCtx;
  ctx.logger.info('{{plugin_name_display}} plugin activated!');

  // Example: make the pet say something
  ctx.pet.say('Hello! {{plugin_name_display}} is ready.');

  // Example: set up a periodic task
  // ctx.timer.setInterval(() => {
  //   ctx.logger.info('Periodic check...');
  // }, 60000);
}

/**
 * Called when the plugin is deactivated.
 * Clean up timers, listeners, etc.
 */
function onDeactivate() {
  ctx.logger.info('{{plugin_name_display}} plugin deactivated.');
}

/**
 * Called for subscribed events.
 * @param {string} event - Event name
 * @param {*} payload - Event payload
 */
async function onEvent(event, payload) {
  ctx.logger.debug(`Received event: ${event}`, payload);
}

/**
 * Called when plugin configuration changes.
 * @param {Object} config - New configuration
 */
async function onConfigChange(config) {
  ctx.logger.info('Configuration updated:', config);
}

module.exports = {
  onActivate,
  onDeactivate,
  onEvent,
  onConfigChange,
};
