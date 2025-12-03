# Dynamic Island Widget Setup

## Описание
Dynamic Island виджет для быстрого добавления питания. При нажатии на виджет пользователь переходит в раздел добавления питания.

## Требования
- iOS 16.0+
- Xcode 14.0+
- Expo SDK 54+

## Настройка

### 1. Установка зависимостей
```bash
npx expo install expo-notifications
```

### 2. Настройка app.json
Добавьте в `app.json`:
```json
{
  "expo": {
    "plugins": [
      [
        "expo-notifications",
        {
          "icon": "./assets/notification-icon.png",
          "color": "#EB6C3E",
          "sounds": []
        }
      ]
    ],
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.calify.app",
      "infoPlist": {
        "UIBackgroundModes": ["remote-notification"]
      }
    }
  }
}
```

### 3. Настройка ActivityKit (для iOS 16+)
Для настоящего Dynamic Island виджета требуется:
1. Создать ActivityKit Extension в Xcode
2. Настроить Activity Attributes
3. Добавить нативные модули

### 4. Альтернативное решение
Используйте локальные уведомления с глубокими ссылками:
- При нажатии на уведомление → открывается приложение → переход в раздел добавления питания

## Реализация

См. `src/utils/dynamicIsland.ts` для базовой реализации через уведомления.

## Примечание
Настоящий Dynamic Island виджет требует нативной разработки на Swift/SwiftUI. Для React Native/Expo это ограничено, но можно использовать:
- Локальные уведомления с глубокими ссылками
- Нативные модули через Expo Modules API
- ActivityKit Extension (требует нативной разработки)

