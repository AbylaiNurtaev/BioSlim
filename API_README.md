# 🔧 Настройка API для Calify

## Конфигурация API URL

API URL настраивается в файле `/src/config/api.ts`

```typescript
export const API_URL = __DEV__ ? 'http://localhost:3000' : 'https://your-production-url.com';
```

### Изменение URL для разработки

1. Откройте файл `src/config/api.ts`
2. Измените `http://localhost:3000` на адрес вашего сервера
3. Перезапустите приложение

### Изменение URL для продакшена

Измените `https://your-production-url.com` на адрес вашего production сервера

## 📡 API Endpoints

Все endpoints определены в `src/config/api.ts`:

```typescript
export const API_ENDPOINTS = {
  REGISTER: '/auth/register',
  LOGIN: '/auth/login',
  PROFILE: '/auth/profile',
  GOOGLE_MOBILE: '/auth/google/mobile',
};
```

## 🔐 Как работает авторизация

### Регистрация (Sign Up)

1. Пользователь вводит email и пароль на экране `SignUpScreen`
2. Данные сохраняются в контексте
3. Пользователь проходит опрос (имя, пол, активность, цели и т.д.)
4. На экране `ResultsScreen` все данные отправляются на `/auth/register`
5. `access_token` и данные пользователя сохраняются в AsyncStorage

### Вход (Login)

1. Пользователь вводит email и пароль на экране `LoginScreen`
2. Запрос отправляется на `/auth/login`
3. `access_token` и данные пользователя сохраняются в AsyncStorage
4. Пользовательские данные обновляются в контексте

## 📦 Структура данных для регистрации

### Обязательные поля:
- `email` (string)
- `password` (string)
- `name` (string)

### Опциональные поля:
- `gender` (string): "мужской" | "женский"
- `activityLevel` (string): "низкий" | "средний" | "высокий" | "очень высокий"
- `referralSource` (string): "Instagram" | "TikTok" | "YouTube" | "друзья" | "Google" | "другое"
- `height` (string): рост в см
- `weight` (string): вес в кг
- `goal` (string): "похудение" | "набор массы" | "поддержание веса"
- `targetWeight` (string): целевой вес в кг
- `speed` (string): скорость достижения цели
- `dietType` (string): "всеядное" | "вегетарианство" | "веганство" | "кето" | "палео" | "средиземноморская" | "другое"

## 🎯 Маппинг полей

Приложение автоматически маппит значения из UI в формат API:

### Пол
- UI: `male` → API: `"мужской"`
- UI: `female` → API: `"женский"`

### Уровень активности
- UI: `0` → API: `"низкий"`
- UI: `1-2` → API: `"средний"`
- UI: `3-4` → API: `"высокий"`
- UI: `5+` → API: `"очень высокий"`

### Источник
- UI: `instagram` → API: `"Instagram"`
- UI: `tiktok` → API: `"TikTok"`
- UI: `youtube` → API: `"YouTube"`
- UI: `friend` → API: `"друзья"`
- UI: `search` → API: `"Google"`
- UI: `other` → API: `"другое"`

### Цель
- UI: `lose` → API: `"похудение"`
- UI: `gain` → API: `"набор массы"`
- UI: `maintain` → API: `"поддержание веса"`

### Тип питания
- UI: `classic` → API: `"всеядное"`
- UI: `vegetarian` → API: `"вегетарианство"`
- UI: `vegan` → API: `"веганство"`
- UI: `keto` → API: `"кето"`
- UI: `paleo` → API: `"палео"`
- UI: `mediterranean` → API: `"средиземноморская"`
- UI: `other` → API: `"другое"`

## 🛠️ Тестирование API

### Проверка доступности сервера

```bash
curl http://localhost:3000/auth/register
```

### Пример запроса регистрации

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Иван Иванов",
    "gender": "мужской",
    "activityLevel": "средний",
    "height": "180",
    "weight": "80",
    "goal": "похудение"
  }'
```

### Пример ответа при успешной регистрации

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "test@example.com",
    "name": "Иван Иванов"
  }
}
```

## 🐛 Отладка

### Логи API

Все API запросы и ошибки логируются в консоль:

```javascript
console.log('API Error:', error);
console.error('Registration error:', error);
console.error('Login error:', error);
```

### Проверка сохраненных данных

Данные пользователя хранятся в контексте `OnboardingContext`. Для проверки:

```javascript
const { userData, authToken } = useOnboarding();
console.log('User Data:', userData);
console.log('Auth Token:', authToken);
```

## 📱 Работа с AsyncStorage

Токен авторизации и данные пользователя сохраняются в AsyncStorage:

```javascript
// Сохранение токена
await AsyncStorage.setItem('access_token', token);

// Сохранение данных пользователя
await AsyncStorage.setItem('user', JSON.stringify(user));

// Получение токена
const token = await AsyncStorage.getItem('access_token');

// Получение данных пользователя
const userString = await AsyncStorage.getItem('user');
const user = JSON.parse(userString);

// Удаление при выходе
await AsyncStorage.removeItem('access_token');
await AsyncStorage.removeItem('user');
```

## 🔄 Обновление зависимостей

Установленные зависимости:
- `@react-native-async-storage/async-storage` - для хранения токена

```bash
npm install @react-native-async-storage/async-storage
```

## 💡 Советы

1. **Локальная разработка**: Используйте ngrok для тестирования на реальном устройстве:
   ```bash
   ngrok http 3000
   # Обновите API_URL на полученный URL
   ```

2. **Обработка ошибок**: Все ошибки API отображаются пользователю через Alert

3. **Валидация email**: Email проходит валидацию перед отправкой на сервер

4. **Безопасность пароля**: Минимальная длина пароля - 6 символов

## 🛠️ Коды ответов

| Код | Описание                                             |
| --- | ---------------------------------------------------- |
| 200 | OK - Запрос успешен                                  |
| 201 | Created - Ресурс создан                              |
| 400 | Bad Request - Неверные данные                        |
| 401 | Unauthorized - Не авторизован                        |
| 409 | Conflict - Конфликт (например, email уже существует) |
| 500 | Internal Server Error - Ошибка сервера               |

## 📞 Структура ошибок

Все ошибки возвращаются в следующем формате:

```json
{
  "statusCode": 400,
  "message": ["Сообщение об ошибке"],
  "error": "Bad Request"
}
```

Или:

```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

Приложение автоматически обрабатывает эти ошибки и отображает пользователю через Alert.

## 🚀 Production Checklist

- [ ] Обновить `API_URL` для production
- [ ] Настроить HTTPS
- [ ] Добавить обработку refresh token (если нужно)
- [ ] Настроить таймауты запросов
- [ ] Добавить retry логику для failed requests
- [ ] Настроить error tracking (Sentry и т.д.)

