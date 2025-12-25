# 🚀 Dynamic Island - Быстрый старт

## Что уже сделано ✅

Все файлы уже созданы и готовы к использованию:

### iOS нативные файлы

- ✅ `ios/BioSlim/FoodScanActivityAttributes.swift` - структура данных
- ✅ `ios/BioSlim/FoodScanActivityManager.swift` - менеджер Live Activities
- ✅ `ios/BioSlim/FoodScanActivityManager.m` - мост для React Native
- ✅ `ios/FoodScanWidget/FoodScanWidget.swift` - SwiftUI виджет
- ✅ `ios/FoodScanWidget/Info.plist` - конфигурация виджета
- ✅ `ios/FoodScanWidget/FoodScanWidget.entitlements` - разрешения
- ✅ `ios/FoodScanWidget/Assets.xcassets/` - ресурсы

### React Native файлы

- ✅ `src/modules/DynamicIsland.ts` - TypeScript модуль
- ✅ `src/hooks/useDynamicIsland.ts` - React Hook
- ✅ `src/examples/DynamicIslandExample.tsx` - пример использования

### Обновленные файлы

- ✅ `ios/BioSlim/BioSlim.entitlements` - добавлена поддержка Live Activities
- ✅ `ios/BioSlim/Info.plist` - добавлен NSSupportsLiveActivities

## 📋 Что нужно сделать вручную

### 1. Открыть Xcode (5 минут)

```bash
cd ios
open BioSlim.xcworkspace
```

### 2. Создать Widget Extension (2 минуты)

1. **File → New → Target**
2. Выберите **Widget Extension**
3. Настройки:
   - Product Name: `FoodScanWidget`
   - Bundle Identifier: `com.calify.app.FoodScanWidget`
   - ✅ Include Live Activity
   - Team: ваш Apple Developer team
4. **Finish**

### 3. Добавить файлы в проект (3 минуты)

#### В основное приложение (BioSlim):

Найдите в Project Navigator папку `BioSlim` и перетащите туда:

- `FoodScanActivityAttributes.swift`
- `FoodScanActivityManager.swift`
- `FoodScanActivityManager.m`

При добавлении убедитесь:

- ✅ Copy items if needed
- ✅ Target: BioSlim

#### В Widget Extension (FoodScanWidget):

Найдите в Project Navigator папку `FoodScanWidget` (созданную в шаге 2).

**Удалите** стандартные файлы (если Xcode их создал):

- ❌ `FoodScanWidget.swift` (старый)
- ❌ `FoodScanWidgetLiveActivity.swift`
- ❌ `FoodScanWidgetBundle.swift`

**Добавьте** наши файлы:

- Перетащите из Finder в Xcode:
  - `ios/FoodScanWidget/FoodScanWidget.swift`
  - `ios/FoodScanWidget/Info.plist`
  - `ios/FoodScanWidget/FoodScanWidget.entitlements`
  - `ios/FoodScanWidget/Assets.xcassets/` (всю папку)

При добавлении убедитесь:

- ✅ Copy items if needed
- ✅ Target: FoodScanWidget

#### ⚠️ ВАЖНО: Общий файл для обоих таргетов

`FoodScanActivityAttributes.swift` должен быть в **обоих** таргетах:

1. Выберите файл в Project Navigator
2. Откройте File Inspector (справа, иконка документа)
3. В разделе **Target Membership** отметьте:
   - ✅ BioSlim
   - ✅ FoodScanWidget

### 4. Настроить Signing & Capabilities (2 минуты)

#### Для BioSlim:

1. Выберите проект → таргет **BioSlim**
2. **Signing & Capabilities**
3. Нажмите **+ Capability**, добавьте:
   - **Push Notifications**
   - **App Groups**
     - Group Identifier: `group.com.calify.app`

#### Для FoodScanWidget:

1. Выберите таргет **FoodScanWidget**
2. **Signing & Capabilities**
3. Нажмите **+ Capability**, добавьте:
   - **App Groups**
     - Group Identifier: `group.com.calify.app` (тот же!)

### 5. Проверить Build Settings (1 минута)

Для таргета **FoodScanWidget**:

- **Build Settings** → **iOS Deployment Target** → `16.2` (или выше)

### 6. Пересобрать проект (5 минут)

```bash
# Вернитесь в корень проекта
cd ..

# Очистите кэш
npm run clear

# Пересоберите iOS
npx expo run:ios
```

## 🎉 Готово!

Теперь можете использовать Dynamic Island в коде:

```typescript
import { useDynamicIsland } from "./src/hooks/useDynamicIsland";

function MyScreen() {
  const { start, setupHandlers } = useDynamicIsland();

  useEffect(() => {
    // Запускаем Dynamic Island
    start();

    // Настраиваем обработчики
    const unsubscribe = setupHandlers(
      () => navigation.navigate("ScanFood", { openCamera: true }),
      () => navigation.navigate("ScanFood", { openGallery: true })
    );

    return unsubscribe;
  }, []);

  return <View>...</View>;
}
```

## 🐛 Если что-то не работает

### Ошибка сборки

```bash
cd ios
pod install
cd ..
npm run clear
npx expo run:ios
```

### Widget не появляется

1. Проверьте, что устройство iPhone 14 Pro или новее
2. Проверьте iOS версию (должно быть 16.2+)
3. В **Настройки → Face ID и пароль → Разрешить при блокировке** → включите **Live Activities**

### Deep Links не работают

1. Убедитесь, что `setupHandlers()` вызван
2. Проверьте консоль на наличие логов
3. Проверьте, что URL схема `calify://` в `Info.plist`

## 📚 Дополнительно

- Полная документация: `DYNAMIC_ISLAND_IMPLEMENTATION_GUIDE.md`
- Пример кода: `src/examples/DynamicIslandExample.tsx`

---

**Удачи! 🎊** При возникновении вопросов см. полную документацию.
