# Weather Reminder Plugin

Weather-aware reminder plugin for Desktop Pet Generator. Checks weather every 30 minutes using the free Open-Meteo API and notifies about rain and extreme temperatures.

## Features

- **Free API**: Uses Open-Meteo (no API key required)
- **Rain alerts**: Umbrella reminder at >60% precipitation probability, heavy rain alert at >80%
- **Heat warning**: Alert when temperature exceeds 35°C
- **Dual notification**: Pet speech bubble + system notification
- **Mood sync**: Pet mood changes based on weather (happy, worried, hot, cold, etc.)
- **Dynamic city switching**: Change city at runtime via `weather:setCity` event
- **10 built-in Chinese cities**: Beijing, Shanghai, Guangzhou, Shenzhen, Chengdu, Hangzhou, Wuhan, Xi'an, Nanjing, Chongqing

## Permissions

| Permission | Purpose |
|-----------|---------|
| `network` | Fetch weather data from Open-Meteo API |
| `notification` | Show weather alerts |
| `timer` | Periodic weather checks (every 30 min) |
| `storage` | Save city preference and last weather data |
| `pet.state.read` | Read pet current mood |
| `pet.state.write` | Update pet mood based on weather |

## Events

### Handled Events

- **`weather:setCity`** - Change the monitored city
  ```json
  { "city": "shanghai" }
  ```

### Available Cities

`beijing`, `shanghai`, `guangzhou`, `shenzhen`, `chengdu`, `hangzhou`, `wuhan`, `xian`, `nanjing`, `chongqing`
