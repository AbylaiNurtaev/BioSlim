# Настройка Push-уведомлений для Production

## Проблема

Уведомления не работают на production после выпуска приложения через Expo.

## Что было исправлено

### 1. ✅ Добавлена конфигурация в `app.json`

- Добавлен плагин `expo-notifications` с настройками
- Добавлена секция `notification` с базовыми настройками
- Добавлены необходимые разрешения для Android

### 2. ✅ Обновлен код получения токена

- Теперь передается `projectId` в `getExpoPushTokenAsync()` для production
- Добавлено логирование для отладки

## Что нужно сделать ДО следующей сборки

### Для iOS (APNs - Apple Push Notification Service)

1. **Настройте credentials в EAS:**

```bash
eas credentials
```

2. **Выберите iOS → Push Notifications:**

   - EAS автоматически создаст APNs ключ или сертификат
   - Или загрузите свой APNs ключ (.p8) из Apple Developer Portal

3. **Проверьте в Apple Developer Portal:**
   - Убедитесь, что Push Notifications включены в App ID
   - Bundle ID: `com.calify.app`

### Для Android (FCM - Firebase Cloud Messaging)

**Вариант 1: Использовать Expo Push Notification Service (рекомендуется для начала)**

- Не требует дополнительной настройки
- Работает из коробки после исправлений

**Вариант 2: Использовать FCM (для лучшей производительности)**

1. **Создайте проект в Firebase Console:**

   - https://console.firebase.google.com/
   - Добавьте Android приложение с package: `com.calify.app`

2. **Скачайте `google-services.json`:**

   - Поместите в корень проекта: `./google-services.json`
   - (Уже указано в app.json)

3. **Настройте credentials в EAS:**

```bash
eas credentials
```

- Выберите Android → Push Notifications
- Загрузите FCM Server Key из Firebase Console

## Проверка работы уведомлений

### 1. После сборки production версии:

```bash
# iOS
eas build --platform ios --profile production

# Android
eas build --platform android --profile production
```

### 2. Тестирование токена:

После установки приложения на устройство, проверьте логи:

- Должно появиться: `✅ Expo push token получен успешно`
- Должно появиться: `✅ Device registered for push notifications`

### 3. Отправка тестового уведомления:

Используйте Expo Push Notification Tool:

- https://expo.dev/notifications

Или через API:

```bash
curl -H "Content-Type: application/json" \
  -X POST https://exp.host/--/api/v2/push/send \
  -d '{
    "to": "ExponentPushToken[ВАШ_ТОКЕН]",
    "title": "Тест",
    "body": "Проверка уведомлений"
  }'
```

## Возможные проблемы

### Проблема: Токен не получается

**Решение:**

- Проверьте, что `projectId` правильно указан в `app.json` → `extra.eas.projectId`
- Убедитесь, что приложение собрано через EAS Build (не Expo Go)
- Проверьте логи на наличие ошибок

### Проблема: Уведомления не приходят на iOS

**Решение:**

- Убедитесь, что APNs credentials настроены в EAS
- Проверьте, что в Xcode включена capability "Push Notifications"
- Убедитесь, что используется production сертификат (не development)

### Проблема: Уведомления не приходят на Android

**Решение:**

- Если используете FCM, проверьте `google-services.json`
- Проверьте, что разрешения добавлены в `app.json`
- Убедитесь, что приложение имеет разрешение на уведомления в настройках устройства

## Важные замечания

1. **Expo Go не поддерживает push-уведомления в production**

   - Уведомления работают только в standalone builds (через EAS Build)

2. **Development vs Production**

   - Development builds используют development APNs сертификат
   - Production builds требуют production APNs сертификат
   - Убедитесь, что используете правильный профиль сборки

3. **Проверка credentials:**

```bash
# Проверить текущие credentials
eas credentials

# Удалить и пересоздать (если нужно)
eas credentials --platform ios
eas credentials --platform android
```

## Следующие шаги

1. ✅ Настроить APNs credentials для iOS через `eas credentials`
2. ✅ (Опционально) Настроить FCM для Android
3. ✅ Пересобрать production версию
4. ✅ Протестировать получение токена
5. ✅ Отправить тестовое уведомление

## Полезные ссылки

- [Expo Notifications Documentation](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [EAS Build Credentials](https://docs.expo.dev/app-signing/managed-credentials/)
- [Expo Push Notification Tool](https://expo.dev/notifications)
- [Firebase Console](https://console.firebase.google.com/)
