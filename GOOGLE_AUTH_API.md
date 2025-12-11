# Google Authentication API Endpoints

## Обзор

После интеграции с Clerk, приложение использует следующий flow для Google авторизации:

1. Пользователь авторизуется через Clerk (Google OAuth)
2. Приложение получает `access_token` от Clerk
3. Приложение проверяет email через `/auth/google/check-email`
4. Если пользователь существует - входит через `/auth/google/mobile`
5. Если пользователь новый - проходит опрос, затем регистрируется через `/auth/google/mobile` с данными опроса

## Endpoints

### POST /auth/google/check-email

Проверяет, существует ли пользователь по `access_token` от Clerk. Бэкенд сам получает email от Clerk и проверяет существование пользователя в базе данных.

**Request Body:**
```json
{
  "access_token": "clerk_access_token_here"
}
```

**Response (пользователь существует):**
```json
{
  "exists": true,
  "email": "user@example.com",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "name": "Имя Пользователя",
    "provider": "google"
  }
}
```

**Response (пользователь не существует):**
```json
{
  "exists": false,
  "email": "user@example.com",
  "user": null
}
```

**Важно:** Бэкенд должен:
1. Проверить `access_token` через Clerk API
2. Получить email пользователя от Clerk
3. Проверить существование пользователя в БД по email
4. Вернуть результат с email в ответе

**Status Codes:**
- `200` - Успешно
- `400` - Неверный формат email
- `500` - Ошибка сервера

---

### POST /auth/google/mobile

Улучшенный эндпоинт для Google авторизации/регистрации через Clerk. Поддерживает как вход существующих пользователей, так и регистрацию новых с данными опроса.

**Request Body (Clerk token):**
```json
{
  "idToken": "clerk_session_token_here",
  "isClerkToken": true
}
```

**Request Body (регистрация нового пользователя после опроса):**
```json
{
  "idToken": "clerk_session_token_here",
  "isClerkToken": true,
  "onboardingData": {
    "name": "Имя",
    "gender": "male",
    "activityLevel": "moderate",
    "referralSource": "friend",
    "height": "175",
    "weight": "70",
    "goal": "lose",
    "targetWeight": "65",
    "speed": "moderate",
    "dietType": "balanced",
    "weightFluctuation": "stable"
  }
}
```

**Важно для бэкенда:**

Если `isClerkToken: true`, бэкенд должен:

1. **Проверить Clerk session token** через Clerk Backend API:
   ```javascript
   const clerkClient = require('@clerk/clerk-sdk-node');
   const session = await clerkClient.sessions.verifyToken(idToken);
   ```

2. **Получить Google ID Token** из OAuth connection пользователя:
   ```javascript
   const user = await clerkClient.users.getUser(session.userId);
   const googleConnection = user.externalAccounts.find(
     account => account.provider === 'oauth_google'
   );
   const googleIdToken = googleConnection?.verification?.externalVerificationToken;
   ```

3. **Верифицировать Google ID Token** через Google API:
   ```javascript
   const { OAuth2Client } = require('google-auth-library');
   const client = new OAuth2Client(GOOGLE_CLIENT_ID);
   const ticket = await client.verifyIdToken({
     idToken: googleIdToken,
     audience: GOOGLE_CLIENT_ID,
   });
   const payload = ticket.getPayload();
   ```

4. **Создать/найти пользователя** в БД используя данные из Google ID Token

**Response (успешный вход):**
```json
{
  "access_token": "backend_jwt_token",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "name": "Имя Пользователя",
    "provider": "google"
  },
  "isNewUser": false,
  "action": "logged_in"
}
```

**Response (успешная регистрация):**
```json
{
  "access_token": "backend_jwt_token",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "name": "Имя Пользователя",
    "provider": "google",
    "gender": "male",
    "height": "175",
    "weight": "70",
    "goal": "lose",
    "targetWeight": "65"
  },
  "isNewUser": true,
  "action": "registered"
}
```

**Status Codes:**
- `200` - Успешно
- `400` - Неверный формат данных
- `401` - Неверный access_token от Clerk
- `500` - Ошибка сервера

---

## Flow диаграмма

```
┌─────────────────┐
│  Пользователь   │
│  нажимает       │
│  "Войти через   │
│  Google"        │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Clerk OAuth    │
│  авторизация    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Получение      │
│  access_token   │
│  от Clerk       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  POST /auth/    │
│  google/check-  │
│  email          │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐ ┌────────┐
│ exists │ │ !exists│
│ = true │ │ = false│
└───┬────┘ └───┬────┘
    │          │
    │          ▼
    │    ┌──────────────┐
    │    │  Сохранение │
    │    │  данных      │
    │    │  Google      │
    │    └──────┬───────┘
    │           │
    │           ▼
    │    ┌──────────────┐
    │    │  Прохождение │
    │    │  опроса      │
    │    │  регистрации │
    │    └──────┬───────┘
    │           │
    │           ▼
    │    ┌──────────────┐
    │    │  POST /auth/  │
    │    │  google/mobile│
    │    │  с            │
    │    │  onboardingData│
    │    └──────┬───────┘
    │           │
    ▼           ▼
┌─────────────────┐
│  POST /auth/    │
│  google/mobile  │
│  (вход)         │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Сохранение     │
│  access_token   │
│  и переход      │
│  в приложение   │
└─────────────────┘
```

## Важные замечания

1. **access_token от Clerk**: Это не JWT токен от вашего бэкенда, а токен от Clerk. Вам нужно:
   - Проверить токен через Clerk API
   - Получить данные пользователя (email, name)
   - Создать/найти пользователя в вашей БД
   - Вернуть ваш собственный JWT токен

2. **Проверка токена Clerk**: Используйте Clerk Backend API для проверки `access_token`:
   ```javascript
   // Пример для Node.js
   const clerkClient = require('@clerk/clerk-sdk-node');
   const user = await clerkClient.verifyToken(access_token);
   ```

3. **onboardingData опционально**: Поле `onboardingData` присутствует только при регистрации нового пользователя после опроса.

4. **Поля onboardingData**: Все поля опциональны, но рекомендуется валидировать обязательные поля на бэкенде.

## Примеры использования

### Проверка email (Frontend)

```typescript
const checkResponse = await apiService.checkEmailByGoogle('user@example.com');
if (checkResponse.data?.exists) {
  // Пользователь существует
} else {
  // Новый пользователь
}
```

### Вход через Google (Frontend)

```typescript
const signInResponse = await apiService.googleSignIn(
  clerkAccessToken,
  { email: 'user@example.com', name: 'Имя' }
);
```

### Регистрация через Google после опроса (Frontend)

```typescript
const registerResponse = await apiService.googleSignIn(
  clerkAccessToken,
  { email: 'user@example.com', name: 'Имя' },
  {
    name: 'Имя',
    gender: 'male',
    height: '175',
    weight: '70',
    // ... другие поля опроса
  }
);
```

## Интеграция с Clerk

Для проверки `access_token` от Clerk на бэкенде:

```javascript
// Установка
npm install @clerk/clerk-sdk-node

// Использование
const { clerkClient } = require('@clerk/clerk-sdk-node');

async function verifyClerkToken(accessToken) {
  try {
    const user = await clerkClient.verifyToken(accessToken);
    return {
      email: user.emailAddresses[0]?.emailAddress,
      name: user.firstName || user.fullName,
      clerkId: user.id,
    };
  } catch (error) {
    throw new Error('Invalid Clerk token');
  }
}
```

