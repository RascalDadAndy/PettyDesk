# Drink Water Reminder Plugin

Regular water drinking reminder for Desktop Pet Generator. Reminds you to drink water every 60 minutes (configurable).

## Features

- **Default 60-minute interval**: Reminds you to drink water hourly
- **Random messages**: 10 different reminder messages for variety
- **Interactive confirmation**: `drink:drank` event resets the timer
- **Dynamic interval**: Change reminder frequency at runtime via `drink:setInterval` event
- **Pet mood integration**: Pet shows "thirsty" mood on reminder, "happy" when you drink
- **Usage tracking**: Counts total reminders and drinks consumed
- **Proper cleanup**: Timer handles cleaned up on deactivation

## Permissions

| Permission | Purpose |
|-----------|---------|
| `notification` | Show drink water notifications |
| `timer` | Schedule periodic reminders |
| `pet.state.read` | Read current pet state |
| `pet.state.write` | Update pet mood and speech |

## Events

### Handled Events

- **`drink:drank`** - User confirms they drank water (resets timer)
  ```json
  {}
  ```

- **`drink:setInterval`** - Change reminder interval (minutes, range: 5-480)
  ```json
  { "minutes": 30 }
  ```

## Usage

After activation, the plugin will:
1. Wait for the configured interval (default 60 min)
2. Show a reminder notification with a random friendly message
3. Set pet mood to "thirsty"
4. Reset timer when user triggers `drink:drank` event

Track your hydration stats:
- `storage.get('totalDrinks')` - Total times you confirmed drinking
- `storage.get('reminderCount')` - Total reminders sent
