# 🏝️ Dynamic Island для Calify

<div align="center">

![iOS](https://img.shields.io/badge/iOS-16.2+-black?logo=apple&logoColor=white)
![iPhone](https://img.shields.io/badge/iPhone-14%20Pro%2B-5AC8FA?logo=apple&logoColor=white)
![Swift](https://img.shields.io/badge/Swift-5.9-orange?logo=swift&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=white)
![Status](https://img.shields.io/badge/Status-Ready-success)

**Полноценная интеграция Dynamic Island для быстрого сканирования еды**

[Quick Start](#-быстрый-старт) • [Документация](#-документация) • [Примеры](#-примеры) • [API](#-api)

</div>

---

## 🎯 Что это?

Dynamic Island интеграция позволяет пользователям iPhone 14 Pro и новее **мгновенно** открывать камеру для сканирования еды прямо из Dynamic Island - без необходимости открывать приложение!

## ✨ Возможности

| Функция | Описание |
|---------|----------|
| 📸 **Быстрая камера** | Один тап - камера открыта |
| 🖼️ **Галерея** | Выбор фото из галереи |
| 🎨 **3 режима отображения** | Compact, Expanded, Minimal |
| 🔗 **Deep Links** | Плавная навигация |
| ⚡ **Live Activities** | Нативный iOS API |
| 🔋 **Энергоэффективно** | Минимальное использование батареи |

## 🎨 Дизайн

### 📱 Compact (Компактный)

```
┌─────────────────────────────────┐
│  🍎  [  📷    🍴  ]  🔋 📶 %   │
└─────────────────────────────────┘
     ↑         ↑
  Dynamic   Иконки
  Island    
```

### 🔽 Expanded (Расширенный)

```
┌─────────────────────────────────┐
│                                  │
│    📷 Сканировать еду    📊     │
│                                  │
│    Нажмите для сканирования     │
│                                  │
│  [  📷 Камера  ] [🖼️ Галерея] │
│                                  │
└─────────────────────────────────┘
```

### 🔸 Minimal (Минимальный)

```
┌─────────────────────────────────┐
│  🍎  [ 📷 ]  🔋 📶 %            │
└─────────────────────────────────┘
```

## 🚀 Быстрый старт

### 1️⃣ Откройте Xcode

```bash
cd ios && open BioSlim.xcworkspace
```

### 2️⃣ Создайте Widget Extension

- **File → New → Target → Widget Extension**
- Product Name: `FoodScanWidget`
- ✅ Include Live Activity

### 3️⃣ Добавьте файлы

Все файлы уже созданы! Просто перетащите их в Xcode:

**В BioSlim:**
- `FoodScanActivityAttributes.swift`
- `FoodScanActivityManager.swift`
- `FoodScanActivityManager.m`

**В FoodScanWidget:**
- `FoodScanWidget.swift`
- `Info.plist`
- `FoodScanWidget.entitlements`
- `Assets.xcassets/`

### 4️⃣ Настройте Capabilities

Для обоих таргетов добавьте:
- App Groups: `group.com.calify.app`

Для BioSlim также:
- Push Notifications

### 5️⃣ Пересоберите

```bash
npm run clear && npx expo run:ios
```

**Готово! 🎉**

Подробная инструкция: [DYNAMIC_ISLAND_QUICK_START.md](./DYNAMIC_ISLAND_QUICK_START.md)

## 💻 Использование

### Простейший пример

```typescript
import { useDynamicIsland } from './src/hooks/useDynamicIsland';

function App() {
  const { start } = useDynamicIsland();

  useEffect(() => {
    start(); // Запускаем Dynamic Island
  }, []);

  return <YourApp />;
}
```

### С навигацией

```typescript
import { useDynamicIsland } from './src/hooks/useDynamicIsland';

function App() {
  const { start, setupHandlers } = useDynamicIsland();
  const navigation = useNavigation();

  useEffect(() => {
    start();

    const unsubscribe = setupHandlers(
      // Кнопка "Камера"
      () => navigation.navigate('ScanFood', { openCamera: true }),
      // Кнопка "Галерея"
      () => navigation.navigate('ScanFood', { openGallery: true })
    );

    return unsubscribe;
  }, []);

  return <YourApp />;
}
```

### Обновление текста

```typescript
const { update } = useDynamicIsland();

// Меняем сообщение
await update('Сканирование готово! 📸');
```

## 📚 API

### `useDynamicIsland()`

```typescript
{
  isSupported: boolean;              // Поддерживается ли?
  isActive: boolean;                  // Активен ли?
  isLoading: boolean;                 // Загружается?
  start: () => Promise<boolean>;     // Запустить
  update: (msg: string) => Promise<boolean>; // Обновить
  stop: () => Promise<boolean>;      // Остановить
  setupHandlers: (                    // Настроить обработчики
    onScanFood?: () => void,
    onScanGallery?: () => void
  ) => () => void;
}
```

## 📖 Документация

| Документ | Описание |
|----------|----------|
| [Quick Start](./DYNAMIC_ISLAND_QUICK_START.md) | Быстрая настройка (10 минут) |
| [Implementation Guide](./DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md) | Полная документация |
| [Example Code](./src/examples/DynamicIslandExample.tsx) | Рабочий пример |

## 📦 Структура файлов

```
calify/
├── ios/
│   ├── BioSlim/
│   │   ├── FoodScanActivityAttributes.swift    # Модель данных
│   │   ├── FoodScanActivityManager.swift       # Менеджер
│   │   ├── FoodScanActivityManager.m           # Мост RN
│   │   ├── BioSlim.entitlements                # ✅ Обновлен
│   │   └── Info.plist                          # ✅ Обновлен
│   └── FoodScanWidget/
│       ├── FoodScanWidget.swift                # SwiftUI виджет
│       ├── Info.plist                          # Конфигурация
│       ├── FoodScanWidget.entitlements         # Разрешения
│       └── Assets.xcassets/                    # Ресурсы
├── src/
│   ├── modules/
│   │   └── DynamicIsland.ts                    # TypeScript модуль
│   ├── hooks/
│   │   └── useDynamicIsland.ts                 # React Hook
│   └── examples/
│       └── DynamicIslandExample.tsx            # Демо
└── docs/
    ├── DYNAMIC_ISLAND_README.md                # ← Вы здесь
    ├── DYNAMIC_ISLAND_QUICK_START.md           # Быстрый старт
    └── DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md  # Полная документация
```

## 🎨 Примеры

### Полный пример компонента

См. [DynamicIslandExample.tsx](./src/examples/DynamicIslandExample.tsx) для готового UI с:
- Проверкой поддержки
- Индикатором статуса
- Кнопками управления
- Инструкциями для пользователя

## ⚙️ Требования

| Требование | Версия |
|------------|--------|
| iOS | 16.2+ |
| iPhone | 14 Pro / 14 Pro Max / 15 Pro / 15 Pro Max |
| Xcode | 14.1+ |
| React Native | 0.71+ |
| Expo | 54+ |

## 🐛 Решение проблем

### Dynamic Island не появляется

✅ **Проверьте:**
- iPhone 14 Pro или новее?
- iOS 16.2 или выше?
- Live Activities включены в настройках?

```typescript
const { isSupported } = useDynamicIsland();
console.log('Supported:', isSupported); // Должно быть true
```

### Deep Links не работают

✅ **Проверьте:**
- `setupHandlers()` вызван перед `start()`
- URL схема `calify://` в Info.plist
- Логи в консоли React Native

### Widget не отображается

✅ **Решение:**
```bash
# Полная очистка
npm run clear
rm -rf ios/build
cd ios && pod install && cd ..
npx expo run:ios
```

## 🎯 Следующие шаги

1. ✅ Настроить Dynamic Island (см. Quick Start)
2. 📱 Протестировать на реальном устройстве
3. 🎨 Кастомизировать дизайн (см. Implementation Guide)
4. 🚀 Запустить в production

## 📝 Лицензия

Часть проекта Calify

---

<div align="center">

**Сделано с ❤️ для Calify**

[⬆ Наверх](#-dynamic-island-для-calify)

</div>

