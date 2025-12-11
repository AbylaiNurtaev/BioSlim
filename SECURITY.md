# 🔒 Руководство по безопасности приложения Calify

## Обзор

Этот документ описывает меры безопасности, реализованные в приложении Calify для защиты от кибератак, DDoS и других угроз.

## 🛡️ Реализованные меры безопасности

### 1. Rate Limiting (Защита от DDoS и брутфорса)

Приложение использует многоуровневую систему rate limiting:

- **Авторизация**: 5 запросов в минуту
- **Обычные API**: 30 запросов в минуту
- **Критичные операции**: 3 запроса в минуту

**Реализация**: `src/utils/security.ts` - класс `RateLimiter`

### 2. Валидация и санитизация данных

Все входные данные валидируются и санитизируются перед отправкой на сервер:

- **Строки**: Удаление опасных символов (`<`, `>`, `javascript:`, event handlers)
- **Email**: Валидация формата и длины
- **Числа**: Проверка диапазонов (рост: 50-250 см, вес: 20-300 кг)
- **Даты**: Валидация формата YYYY-MM-DD
- **Токены**: Проверка формата и длины

**Реализация**: `src/utils/security.ts` - функции валидации

### 3. Безопасное хранение токенов

Токены и чувствительные данные хранятся с использованием:

- **Шифрование**: Base64 encoding с hash для проверки целостности
- **Валидация**: Проверка формата перед сохранением
- **Очистка**: Удаление чувствительных полей перед сохранением пользователя

**Реализация**: `src/utils/secureStorage.ts`

**Примечание**: В production рекомендуется использовать:

- `expo-secure-store` для iOS
- `react-native-keychain` для Android
- Или нативные secure storage решения

### 4. Защита API запросов

Все API запросы защищены следующими мерами:

#### Timeout и Retry

- **Timeout**: 30 секунд на запрос
- **Retry**: До 3 попыток с exponential backoff (1s, 2s, 4s)

#### Request Signing

- **Nonce**: Уникальный идентификатор для каждого запроса
- **Timestamp**: Временная метка для защиты от replay атак
- **Signature**: Подпись для критичных операций (опционально)

#### HTTPS Enforcement

- В production все запросы должны использовать HTTPS
- HTTP запросы блокируются в production режиме

**Реализация**: `src/services/api.ts` - метод `request()`

### 5. Обнаружение подозрительной активности

Система автоматически обнаруживает:

- Слишком большие запросы (>10MB)
- Path traversal попытки (`../`)
- XSS попытки (`<script>`, `javascript:`)
- SQL injection попытки (`union select`, `exec()`)

**Реализация**: `src/utils/security.ts` - функция `detectSuspiciousActivity()`

### 6. Безопасное логирование

Логирование не содержит чувствительных данных:

- Токены заменяются на `***REDACTED***`
- Пароли не логируются
- Email и другие PII данные санитизируются

**Реализация**: `src/utils/security.ts` - функция `sanitizeForLogging()`

### 7. Валидация токенов

Все токены проверяются перед использованием:

- Формат JWT (3 части, разделенные точками)
- Длина (10-2000 символов)
- Проверка перед отправкой на сервер

**Реализация**: `src/utils/security.ts` - функция `validateTokenFormat()`

## 📋 Конфигурация безопасности

### Переменные окружения

```bash
# Clerk Publishable Key (уже настроен)
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...

# API URL (должен быть HTTPS в production)
API_URL=https://your-production-api.com
```

### Настройки Rate Limiting

Можно изменить в `src/utils/security.ts`:

```typescript
export const authRateLimiter = new RateLimiter(5, 60000); // 5 запросов в минуту
export const apiRateLimiter = new RateLimiter(30, 60000); // 30 запросов в минуту
export const criticalRateLimiter = new RateLimiter(3, 60000); // 3 запроса в минуту
```

### Настройки Timeout

В `src/services/api.ts`:

```typescript
private requestTimeout: number = 30000; // 30 секунд
private maxRetries: number = 3;
private retryDelay: number = 1000; // 1 секунда
```

## 🔐 Рекомендации для Production

### 1. Использование Secure Storage

Замените текущую реализацию в `src/utils/secureStorage.ts` на:

```bash
npm install expo-secure-store
# или
npm install react-native-keychain
```

### 2. Certificate Pinning

Для дополнительной защиты от MITM атак:

```bash
npm install react-native-cert-pinner
```

### 3. Code Obfuscation

Используйте obfuscation для production builds:

```bash
npm install --save-dev javascript-obfuscator
```

### 4. Environment Variables

Используйте `.env` файлы для секретов (не коммитьте в git):

```bash
# .env.production
EXPO_PUBLIC_API_URL=https://api.calify.com
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...
```

### 5. Backend Security

Убедитесь, что бэкенд также защищен:

- ✅ HTTPS/TLS
- ✅ Rate limiting на уровне сервера
- ✅ CORS настроен правильно
- ✅ Валидация всех входных данных
- ✅ SQL injection защита
- ✅ XSS защита
- ✅ CSRF токены
- ✅ Security headers (HSTS, CSP, X-Frame-Options)

### 6. Мониторинг и логирование

Настройте мониторинг безопасности:

- **Sentry** для отслеживания ошибок
- **LogRocket** для мониторинга сессий
- **Firebase Crashlytics** для crash reporting

## 🚨 Обработка инцидентов безопасности

### При обнаружении подозрительной активности:

1. **Логирование**: Все подозрительные запросы логируются
2. **Блокировка**: Rate limiting автоматически блокирует подозрительные запросы
3. **Уведомление**: В production отправлять уведомления в систему мониторинга

### При компрометации токена:

1. **Немедленный logout**: Пользователь должен выйти из всех устройств
2. **Отзыв токена**: Бэкенд должен отозвать токен
3. **Уведомление**: Уведомить пользователя о подозрительной активности

## 📊 Метрики безопасности

Отслеживайте следующие метрики:

- Количество заблокированных запросов (rate limiting)
- Количество обнаруженных подозрительных активностей
- Количество failed authentication попыток
- Время ответа API (для обнаружения DDoS)

## 🔄 Обновления безопасности

Регулярно обновляйте:

- Зависимости (`npm audit`)
- React Native и Expo SDK
- Security patches
- Certificates и keys

## 📞 Контакты

При обнаружении уязвимостей безопасности, пожалуйста, сообщите:

- Email: security@calify.com
- Не публикуйте уязвимости публично до исправления

## ✅ Security Checklist перед деплоем

- [ ] Все API endpoints используют HTTPS
- [ ] Rate limiting настроен и протестирован
- [ ] Валидация всех входных данных работает
- [ ] Токены хранятся безопасно
- [ ] Чувствительные данные не логируются
- [ ] Environment variables настроены правильно
- [ ] Certificate pinning настроен (опционально)
- [ ] Code obfuscation включен для production
- [ ] Backend security настроен
- [ ] Мониторинг и логирование настроены
- [ ] Security headers настроены на бэкенде
- [ ] CORS настроен правильно
- [ ] SQL injection защита на бэкенде
- [ ] XSS защита на бэкенде

---

**Последнее обновление**: 2024
