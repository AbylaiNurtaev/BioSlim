# 🏝️ Dynamic Island - Руководство по внедрению

## 📋 Описание

Полноценная интеграция Dynamic Island для iPhone 14 Pro и новее. Позволяет пользователям быстро открывать камеру для сканирования еды прямо из Dynamic Island, не открывая приложение.

## ✨ Возможности

- 📸 **Постоянный доступ к камере** - иконка всегда доступна в Dynamic Island
- ⚡ **Быстрое сканирование** - один тап для открытия камеры или галереи
- 🎯 **Компактный и расширенный режимы** - адаптивный UI под разные состояния
- 🔗 **Deep Links** - плавная интеграция с навигацией приложения
- 🔋 **Энергоэффективность** - минимальное использование батареи

## 🎨 Дизайн

### Компактный режим (Compact)
- **Слева**: Иконка камеры (оранжевая)
- **Справа**: Иконка вилки и ножа

### Расширенный режим (Expanded)
- **Заголовок**: "Сканировать еду" с иконками
- **Кнопки**: 
  - 📷 Камера (оранжевый градиент)
  - 🖼️ Галерея (прозрачная)

### Минимальный режим (Minimal)
- Только иконка камеры

## 🛠️ Установка

### Шаг 1: Открыть проект в Xcode

```bash
cd ios
open BioSlim.xcworkspace
```

### Шаг 2: Добавить Widget Extension

1. В Xcode: **File → New → Target**
2. Выберите **Widget Extension**
3. Настройки:
   - **Product Name**: `FoodScanWidget`
   - **Bundle Identifier**: `com.calify.app.FoodScanWidget`
   - **Include Live Activity**: ✅ (отметить!)
4. Нажмите **Finish**

### Шаг 3: Добавить файлы в проект

Все необходимые файлы уже созданы в папках:
- `ios/BioSlim/` - нативные модули для React Native
- `ios/FoodScanWidget/` - Widget Extension

В Xcode:

1. **Для основного приложения (BioSlim)**:
   - Перетащите в проект:
     - `FoodScanActivityAttributes.swift`
     - `FoodScanActivityManager.swift`
     - `FoodScanActivityManager.m`
   - Target Membership: ✅ BioSlim

2. **Для Widget Extension (FoodScanWidget)**:
   - Перетащите в проект:
     - `FoodScanWidget.swift`
     - `Info.plist`
     - `FoodScanWidget.entitlements`
   - Target Membership: ✅ FoodScanWidget
   
3. **Добавьте FoodScanActivityAttributes.swift в оба таргета**:
   - Выберите файл `FoodScanActivityAttributes.swift`
   - В инспекторе справа отметьте: ✅ BioSlim, ✅ FoodScanWidget

### Шаг 4: Настроить Signing & Capabilities

#### Для BioSlim (главное приложение):
1. Перейдите в **Signing & Capabilities**
2. Нажмите **+ Capability**
3. Добавьте:
   - **Push Notifications**
   - **App Groups** → создайте `group.com.calify.app`

#### Для FoodScanWidget:
1. Перейдите в **Signing & Capabilities**
2. Нажмите **+ Capability**
3. Добавьте:
   - **App Groups** → используйте тот же `group.com.calify.app`

### Шаг 5: Настроить Build Settings

1. Выберите таргет **FoodScanWidget**
2. **Build Settings** → **iOS Deployment Target** → установите `16.2` или выше

### Шаг 6: Установить зависимости

Добавьте в `Podfile` (если еще не добавлено):

```ruby
target 'FoodScanWidget' do
  use_frameworks!
  
  # Зависимости для Widget
end
```

Затем выполните:

```bash
cd ios
pod install
```

### Шаг 7: Пересобрать проект

```bash
# Очистить кэш
cd ..
npm run clear

# Пересобрать iOS
npx expo run:ios
```

## 💻 Использование в коде

### Базовое использование

```typescript
import { useDynamicIsland } from './src/hooks/useDynamicIsland';

function MyComponent() {
  const { isSupported, isActive, start, stop } = useDynamicIsland();

  useEffect(() => {
    if (isSupported && !isActive) {
      start(); // Автоматически запускаем
    }
  }, [isSupported]);

  return (
    <View>
      <Text>Dynamic Island: {isActive ? 'Активен' : 'Неактивен'}</Text>
    </View>
  );
}
```

### С обработкой Deep Links

```typescript
import { useDynamicIsland } from './src/hooks/useDynamicIsland';
import { useNavigation } from '@react-navigation/native';

function App() {
  const { setupHandlers, start } = useDynamicIsland();
  const navigation = useNavigation();

  useEffect(() => {
    // Запускаем Dynamic Island
    start();

    // Настраиваем обработчики
    const unsubscribe = setupHandlers(
      // Открыть камеру
      () => {
        navigation.navigate('ScanFood', { openCamera: true });
      },
      // Открыть галерею
      () => {
        navigation.navigate('ScanFood', { openGallery: true });
      }
    );

    return () => unsubscribe();
  }, []);

  return <YourApp />;
}
```

### Обновление сообщения

```typescript
const { update } = useDynamicIsland();

// Обновляем текст в Dynamic Island
await update('Сканирование готово! 📸');
```

## 🎯 API Reference

### `useDynamicIsland()`

Hook для работы с Dynamic Island.

**Возвращает:**
```typescript
{
  isSupported: boolean;      // Поддерживается ли на устройстве
  isActive: boolean;          // Активен ли сейчас
  isLoading: boolean;         // Идет ли загрузка
  start: () => Promise<boolean>;        // Запустить
  update: (msg: string) => Promise<boolean>; // Обновить
  stop: () => Promise<boolean>;         // Остановить
  setupHandlers: (              // Настроить обработчики
    onScanFood?: () => void,
    onScanGallery?: () => void
  ) => () => void;
}
```

### `DynamicIsland` (модуль)

Прямой доступ к функциональности (без React).

```typescript
import DynamicIsland from './src/modules/DynamicIsland';

// Проверить поддержку
const supported = await DynamicIsland.isSupported();

// Запустить
await DynamicIsland.start();

// Обновить
await DynamicIsland.update('Новое сообщение');

// Остановить
await DynamicIsland.stop();

// Проверить статус
const active = DynamicIsland.isActive();
```

## 📱 Требования

- **iOS**: 16.2 или выше
- **Устройство**: iPhone 14 Pro, iPhone 14 Pro Max, iPhone 15 Pro, iPhone 15 Pro Max
- **Xcode**: 14.1 или выше
- **React Native**: 0.71 или выше

## 🐛 Отладка

### Dynamic Island не появляется

1. Проверьте, что устройство поддерживает Dynamic Island
2. Проверьте, что iOS версии 16.2+
3. Убедитесь, что в настройках системы разрешены Live Activities
4. Проверьте логи Xcode на наличие ошибок

### Deep Links не работают

1. Проверьте, что URL схема `calify://` добавлена в `Info.plist`
2. Убедитесь, что `setupHandlers()` вызван до `start()`
3. Проверьте консоль на наличие логов deep links

### Widget не отображается корректно

1. Очистите кэш: `npm run clear`
2. Удалите приложение с устройства
3. Пересоберите: `npx expo run:ios`
4. Проверьте, что все файлы добавлены в правильные таргеты

## 🎨 Кастомизация

### Изменить цвета

Отредактируйте `FoodScanWidget.swift`:

```swift
.foregroundColor(Color(hex: "YOUR_COLOR_HEX"))

.background(
  LinearGradient(
    colors: [Color(hex: "COLOR1"), Color(hex: "COLOR2")],
    startPoint: .leading,
    endPoint: .trailing
  )
)
```

### Изменить иконки

Замените `systemName` на другие SF Symbols:

```swift
Image(systemName: "camera.fill")  // Меняем на другую иконку
```

Доступные иконки: https://developer.apple.com/sf-symbols/

### Изменить текст

```swift
Text("Ваш текст")
  .font(.headline)
  .foregroundColor(.white)
```

## 📚 Примеры

Полный рабочий пример находится в:
- `src/examples/DynamicIslandExample.tsx`

## 🔐 Безопасность

- Все данные передаются через нативный мост React Native
- Deep Links валидируются перед обработкой
- Widget работает в изолированном контексте

## 📝 Лицензия

Часть проекта Calify

## 🤝 Поддержка

При возникновении проблем:
1. Проверьте раздел "Отладка"
2. Посмотрите логи в Xcode
3. Проверьте консоль React Native

---

**Готово! 🎉** Теперь у вас есть полноценная интеграция с Dynamic Island.

