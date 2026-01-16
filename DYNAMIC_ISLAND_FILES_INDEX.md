# 📑 Dynamic Island - Индекс файлов

Я хотел бы чтобы ты реализовал похожий дизайн как на скриншоте на странице лидеров у нас.


## 🗂️ Навигация по всем созданным файлам

Так же давай сделаем подсказки для пользователей которые впервые в нашем приложении. 

### 📖 Документация (начните отсюда!)

| Файл | Описание | Когда читать |
|------|----------|--------------|
| [🏝️_DYNAMIC_ISLAND_ГОТОВО.md](./🏝️_DYNAMIC_ISLAND_ГОТОВО.md) | ⭐ **Главная страница** | Первым делом! |
| [НАЧНИТЕ_ОТСЮДА.md](./НАЧНИТЕ_ОТСЮДА.md) | Краткий обзор | После главной |
| [DYNAMIC_ISLAND_QUICK_START.md](./DYNAMIC_ISLAND_QUICK_START.md) | **Быстрый старт (10 мин)** | Для настройки |
| [DYNAMIC_ISLAND_РЕЗЮМЕ.md](./DYNAMIC_ISLAND_РЕЗЮМЕ.md) | Что сделано + FAQ | Для понимания |
| [DYNAMIC_ISLAND_VISUAL_GUIDE.md](./DYNAMIC_ISLAND_VISUAL_GUIDE.md) | Визуальный гайд | Для дизайна |
| [DYNAMIC_ISLAND_README.md](./DYNAMIC_ISLAND_README.md) | README проекта | Обзор |
| [DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md](./DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md) | Полная документация | Детали |
| [DYNAMIC_ISLAND_CHANGES.md](./DYNAMIC_ISLAND_CHANGES.md) | Список изменений | Что добавлено |
| [DYNAMIC_ISLAND_FILES_INDEX.md](./DYNAMIC_ISLAND_FILES_INDEX.md) | Этот файл | Навигация |



---
Тебе нужно будет раздел друзья перенести в профиль, чтобы там был переключатель как раньше, между профиль / друзья. А вместо вкладки друзья, будут лидеры, где будут пользователи с топами стрикта. 
const getLeaderboard = async () => {
  const token = await AsyncStorage.getItem('access_token');
  
  const response = await fetch('http://YOUR_IP:3000/auth/leaderboard', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  
  const data = await response.json();
  
  if (data.success) {
    console.log('Топ лидеров:', data.data.leaderboard);
    console.log('Мое место:', data.data.currentUser?.rank);
    console.log('Мой стрикт:', data.data.currentUser?.streak);
  }
};

Твоя задача будет там указать пользователей, у которых стрикт в топе. А так же место текущего пользователя, в каком он месте. Если он в топе, то нужно выделить его в топ, если его нету в топе, то тогда поставить 16-м, так как у нас вообщем 15 мест. И указать его кол-во стрикта



### 💻 iOS - Основное приложение (BioSlim)

| Файл | Описание | Язык |
|------|----------|------|
| `ios/BioSlim/FoodScanActivityAttributes.swift` | Модель данных для Live Activity | Swift |
| `ios/BioSlim/FoodScanActivityManager.swift` | Менеджер управления Live Activities | Swift |
| `ios/BioSlim/FoodScanActivityManager.m` | Objective-C мост для React Native | Obj-C |
| `ios/BioSlim/BioSlim.entitlements` | ✏️ Обновлен (Live Activities) | XML |
| `ios/BioSlim/Info.plist` | ✏️ Обновлен (NSSupportsLiveActivities) | XML |

**Итого:** 3 новых файла + 2 обновленных

---

### 📱 iOS - Widget Extension (FoodScanWidget)

| Файл | Описание | Язык |
|------|----------|------|
| `ios/FoodScanWidget/FoodScanWidget.swift` | SwiftUI виджет с Dynamic Island UI | Swift |
| `ios/FoodScanWidget/Info.plist` | Конфигурация Widget Extension | XML |
| `ios/FoodScanWidget/FoodScanWidget.entitlements` | Разрешения (App Groups) | XML |
| `ios/FoodScanWidget/Assets.xcassets/Contents.json` | Asset Catalog | JSON |
| `ios/FoodScanWidget/Assets.xcassets/WidgetBackground.colorset/Contents.json` | Цвет фона виджета | JSON |
| `ios/FoodScanWidget/Assets.xcassets/AccentColor.colorset/Contents.json` | Акцентный цвет | JSON |

**Итого:** 6 новых файлов

---

### ⚛️ React Native - TypeScript модули

| Файл | Описание | Язык |
|------|----------|------|
| `src/modules/DynamicIsland.ts` | Основной модуль для работы с DI | TypeScript |
| `src/hooks/useDynamicIsland.ts` | React Hook для удобного использования | TypeScript |
| `src/examples/DynamicIslandExample.tsx` | Полный пример с UI | TypeScript/React |

**Итого:** 3 новых файла

---

## 📊 Статистика по файлам

### По категориям

```
📖 Документация:     9 файлов   (~2000 строк)
💻 iOS Native:       5 файлов   (~400 строк Swift)
📱 Widget:           6 файлов   (~200 строк Swift/UI)
⚛️ React Native:     3 файлов   (~350 строк TypeScript)
✏️ Обновлено:        3 файла    (~10 строк изменений)
─────────────────────────────────────────────────
   ВСЕГО:           26 файлов   (~3000 строк)
```

### По языкам

```
📝 Markdown:        ~2000 строк (документация)
💎 Swift:           ~600 строк (iOS)
📘 TypeScript:      ~350 строк (React Native)
🔧 Objective-C:     ~10 строк (мост)
🎨 JSON:            ~50 строк (конфигурация)
📄 XML:             ~30 строк (plist/entitlements)
```

---

## 🎯 Рекомендуемый порядок чтения

### Для новичков:

1. 📖 [🏝️_DYNAMIC_ISLAND_ГОТОВО.md](./🏝️_DYNAMIC_ISLAND_ГОТОВО.md) - главная страница
2. 📖 [НАЧНИТЕ_ОТСЮДА.md](./НАЧНИТЕ_ОТСЮДА.md) - краткий обзор
3. 🚀 [DYNAMIC_ISLAND_QUICK_START.md](./DYNAMIC_ISLAND_QUICK_START.md) - настройка
4. 💻 `src/examples/DynamicIslandExample.tsx` - пример кода
5. 🎨 [DYNAMIC_ISLAND_VISUAL_GUIDE.md](./DYNAMIC_ISLAND_VISUAL_GUIDE.md) - дизайн

### Для опытных разработчиков:

1. 📖 [DYNAMIC_ISLAND_РЕЗЮМЕ.md](./DYNAMIC_ISLAND_РЕЗЮМЕ.md) - что сделано
2. 📖 [DYNAMIC_ISLAND_CHANGES.md](./DYNAMIC_ISLAND_CHANGES.md) - список изменений
3. 💻 `ios/FoodScanWidget/FoodScanWidget.swift` - SwiftUI код
4. 💻 `src/modules/DynamicIsland.ts` - TypeScript модуль
5. 📖 [DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md](./DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md) - детали

---

## 🔗 Быстрые ссылки

### Начать использовать:
- 👉 [НАЧНИТЕ_ОТСЮДА.md](./НАЧНИТЕ_ОТСЮДА.md)

### Настроить за 10 минут:
- 🚀 [DYNAMIC_ISLAND_QUICK_START.md](./DYNAMIC_ISLAND_QUICK_START.md)

### Решить проблему:
- 🐛 [DYNAMIC_ISLAND_РЕЗЮМЕ.md](./DYNAMIC_ISLAND_РЕЗЮМЕ.md#-решение-проблем)

### Посмотреть пример кода:
- 💻 [DynamicIslandExample.tsx](./src/examples/DynamicIslandExample.tsx)

### Кастомизировать дизайн:
- 🎨 [FoodScanWidget.swift](./ios/FoodScanWidget/FoodScanWidget.swift)

---

## 📂 Структура директорий

```
calify/
│
├── 📖 Документация (корень проекта)
│   ├── 🏝️_DYNAMIC_ISLAND_ГОТОВО.md          ⭐ НАЧАТЬ ЗДЕСЬ
│   ├── НАЧНИТЕ_ОТСЮДА.md
│   ├── DYNAMIC_ISLAND_QUICK_START.md
│   ├── DYNAMIC_ISLAND_РЕЗЮМЕ.md
│   ├── DYNAMIC_ISLAND_VISUAL_GUIDE.md
│   ├── DYNAMIC_ISLAND_README.md
│   ├── DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md
│   ├── DYNAMIC_ISLAND_CHANGES.md
│   ├── DYNAMIC_ISLAND_FILES_INDEX.md         ← ВЫ ЗДЕСЬ
│   └── DYNAMIC_ISLAND_SETUP.md               (устаревший)
│
├── 📱 ios/
│   ├── BioSlim/
│   │   ├── FoodScanActivityAttributes.swift  ✅ Новый
│   │   ├── FoodScanActivityManager.swift     ✅ Новый
│   │   ├── FoodScanActivityManager.m         ✅ Новый
│   │   ├── BioSlim.entitlements              ✏️ Обновлен
│   │   ├── Info.plist                        ✏️ Обновлен
│   │   └── AppDelegate.swift                 (без изменений)
│   │
│   └── FoodScanWidget/                       ✅ Новая папка
│       ├── FoodScanWidget.swift              ✅ Новый
│       ├── Info.plist                        ✅ Новый
│       ├── FoodScanWidget.entitlements       ✅ Новый
│       └── Assets.xcassets/                  ✅ Новая папка
│           ├── Contents.json
│           ├── WidgetBackground.colorset/
│           │   └── Contents.json
│           └── AccentColor.colorset/
│               └── Contents.json
│
└── ⚛️ src/
    ├── modules/
    │   └── DynamicIsland.ts                  ✅ Новый
    │
    ├── hooks/
    │   └── useDynamicIsland.ts               ✅ Новый
    │
    └── examples/
        └── DynamicIslandExample.tsx          ✅ Новый
```

---

## 🎨 Файлы по функциональности

### 🏗️ Архитектура и модели данных

```
ios/BioSlim/FoodScanActivityAttributes.swift
  └─ Определяет структуру данных для Live Activity
     - ActivityAttributes
     - ContentState
```

### 🔧 Бизнес-логика

```
ios/BioSlim/FoodScanActivityManager.swift
  └─ Управление жизненным циклом Live Activity
     - start() - запуск
     - update() - обновление
     - stop() - остановка
     - areActivitiesEnabled() - проверка
```

### 🌉 Мост React Native

```
ios/BioSlim/FoodScanActivityManager.m
  └─ Objective-C мост
     - Экспорт Swift методов в JavaScript
     - RCT_EXTERN_MODULE макросы
```

### 🎨 UI и презентация

```
ios/FoodScanWidget/FoodScanWidget.swift
  └─ SwiftUI виджет
     - DynamicIsland layouts
       • Compact
       • Expanded
       • Minimal
     - LockScreenLiveActivityView
     - Цветовые хелперы
```

### ⚛️ React интеграция

```
src/modules/DynamicIsland.ts
  └─ TypeScript модуль (singleton)
     - DynamicIslandManager класс
     - Методы API
     - Error handling

src/hooks/useDynamicIsland.ts
  └─ React Hook
     - State management
     - Lifecycle управление
     - Упрощенный API

src/examples/DynamicIslandExample.tsx
  └─ Пример компонента
     - Полный UI
     - Обработка deep links
     - Инструкции для пользователя
```

---

## 🔍 Поиск по ключевым словам

### Хочу настроить цвета:
→ `ios/FoodScanWidget/FoodScanWidget.swift` (строка ~74, ~86)  
→ `ios/FoodScanWidget/Assets.xcassets/AccentColor.colorset/Contents.json`

### Хочу изменить иконки:
→ `ios/FoodScanWidget/FoodScanWidget.swift` (строки с `Image(systemName:)`)

### Хочу изменить текст:
→ `ios/FoodScanWidget/FoodScanWidget.swift` (строки с `Text()`)

### Нужен пример использования:
→ `src/examples/DynamicIslandExample.tsx`  
→ [DYNAMIC_ISLAND_VISUAL_GUIDE.md](./DYNAMIC_ISLAND_VISUAL_GUIDE.md#-примеры-использования)

### Ошибка компиляции:
→ [DYNAMIC_ISLAND_РЕЗЮМЕ.md](./DYNAMIC_ISLAND_РЕЗЮМЕ.md#проблема-ошибки-компиляции-в-xcode)  
→ [DYNAMIC_ISLAND_QUICK_START.md](./DYNAMIC_ISLAND_QUICK_START.md#-если-что-то-не-работает)

### Deep Links не работают:
→ [DYNAMIC_ISLAND_РЕЗЮМЕ.md](./DYNAMIC_ISLAND_РЕЗЮМЕ.md#проблема-deep-links-не-работают)  
→ `src/modules/DynamicIsland.ts` (метод `setupDeepLinkHandlers`)

### API Reference:
→ [DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md](./DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md#-api-reference)  
→ [DYNAMIC_ISLAND_README.md](./DYNAMIC_ISLAND_README.md#-api)

---

## 📱 Файлы для разных платформ

### iOS Native (требуется Xcode):
```
ios/BioSlim/FoodScanActivityAttributes.swift
ios/BioSlim/FoodScanActivityManager.swift
ios/BioSlim/FoodScanActivityManager.m
ios/FoodScanWidget/FoodScanWidget.swift
ios/FoodScanWidget/*.plist
ios/FoodScanWidget/*.entitlements
```

### React Native (JavaScript/TypeScript):
```
src/modules/DynamicIsland.ts
src/hooks/useDynamicIsland.ts
src/examples/DynamicIslandExample.tsx
```

### Конфигурация:
```
ios/BioSlim/BioSlim.entitlements
ios/BioSlim/Info.plist
ios/FoodScanWidget/Info.plist
ios/FoodScanWidget/FoodScanWidget.entitlements
ios/FoodScanWidget/Assets.xcassets/**/*.json
```

### Документация:
```
*.md файлы в корне проекта
```

---

## 🎯 Чек-лист файлов

Перед началом работы убедитесь, что все файлы на месте:

### iOS Native Files
- [ ] `ios/BioSlim/FoodScanActivityAttributes.swift`
- [ ] `ios/BioSlim/FoodScanActivityManager.swift`
- [ ] `ios/BioSlim/FoodScanActivityManager.m`
- [ ] `ios/BioSlim/BioSlim.entitlements` (обновлен)
- [ ] `ios/BioSlim/Info.plist` (обновлен)

### Widget Extension Files
- [ ] `ios/FoodScanWidget/FoodScanWidget.swift`
- [ ] `ios/FoodScanWidget/Info.plist`
- [ ] `ios/FoodScanWidget/FoodScanWidget.entitlements`
- [ ] `ios/FoodScanWidget/Assets.xcassets/Contents.json`
- [ ] `ios/FoodScanWidget/Assets.xcassets/WidgetBackground.colorset/Contents.json`
- [ ] `ios/FoodScanWidget/Assets.xcassets/AccentColor.colorset/Contents.json`

### React Native Files
- [ ] `src/modules/DynamicIsland.ts`
- [ ] `src/hooks/useDynamicIsland.ts`
- [ ] `src/examples/DynamicIslandExample.tsx`

### Documentation Files
- [ ] `🏝️_DYNAMIC_ISLAND_ГОТОВО.md`
- [ ] `НАЧНИТЕ_ОТСЮДА.md`
- [ ] `DYNAMIC_ISLAND_QUICK_START.md`
- [ ] `DYNAMIC_ISLAND_РЕЗЮМЕ.md`
- [ ] `DYNAMIC_ISLAND_VISUAL_GUIDE.md`
- [ ] `DYNAMIC_ISLAND_README.md`
- [ ] `DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md`
- [ ] `DYNAMIC_ISLAND_CHANGES.md`
- [ ] `DYNAMIC_ISLAND_FILES_INDEX.md`

**Все 26 файлов должны быть на месте!**

---

## 🔄 Версионирование

```
Версия: 1.0.0
Дата: 23 декабря 2025
Статус: ✅ Готово к использованию
```

### Changelog:
- ✅ v1.0.0 (23.12.2025) - Первый релиз
  - Создана полная интеграция Dynamic Island
  - 26 файлов (17 новых, 3 обновленных, 6 документов)
  - Поддержка iOS 16.2+
  - React Native интеграция
  - Полная документация

---

<div align="center">

## 🎉 Все файлы готовы!

**Начните с:** [🏝️_DYNAMIC_ISLAND_ГОТОВО.md](./🏝️_DYNAMIC_ISLAND_ГОТОВО.md)

</div>

