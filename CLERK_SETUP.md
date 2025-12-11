# Настройка Clerk для аутентификации

## Что такое Clerk?

Clerk - это современный сервис для управления аутентификацией, который поддерживает:
- ✅ Google OAuth
- ✅ Email/Password
- ✅ Phone authentication
- ✅ Social providers (Apple, Facebook, etc.)
- ✅ Session management
- ✅ User management

## Установка

Пакет уже установлен:
```bash
npm install @clerk/clerk-expo
```

## Настройка

### 1. Получите Publishable Key

1. Зайдите на [Clerk Dashboard](https://dashboard.clerk.com/)
2. Создайте приложение или выберите существующее
3. Скопируйте **Publishable Key** (начинается с `pk_test_` или `pk_live_`)

### 2. Добавьте ключ в app.json

Ключ уже добавлен в `app.json`:
```json
{
  "extra": {
    "clerkPublishableKey": "pk_test_bGlrZWQtYnVycm8tMC5jbGVyay5hY2NvdW50cy5kZXYk"
  }
}
```

Или используйте переменную окружения:
```bash
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_bGlrZWQtYnVycm8tMC5jbGVyay5hY2NvdW50cy5kZXYk
```

### 3. Настройте OAuth провайдеры в Clerk Dashboard

1. Перейдите в **User & Authentication** → **Social Connections**
2. Включите **Google**
3. Настройте OAuth credentials:
   - Client ID
   - Client Secret
4. Добавьте redirect URIs (Clerk автоматически предоставит их)

## Как это работает?

### Google Sign In

1. **Пользователь нажимает "Войти через Google"**
   - `GoogleSignInButton` использует `useOAuth({ strategy: 'oauth_google' })`
2. **Clerk открывает OAuth flow**
   - Пользователь выбирает Google аккаунт
3. **Clerk создает сессию**
   - Возвращает `createdSessionId`
4. **Приложение активирует сессию**
   - `setActive({ session: createdSessionId })`
5. **Пользователь авторизован**
   - `useAuth()` возвращает `isSignedIn: true`
   - `AppContent` автоматически переключается на `AuthenticatedStack`

### Выход из аккаунта

1. **Пользователь нажимает "Выйти"**
   - Вызывается `signOut()` из `useAuth()`
2. **Clerk очищает сессию**
   - `isSignedIn` становится `false`
3. **Навигация переключается**
   - `AppContent` автоматически показывает `OnboardingStack`

## Преимущества Clerk

- ✅ **Не нужно настраивать Google OAuth вручную** - Clerk делает это за вас
- ✅ **Автоматическое управление сессиями** - не нужно хранить токены вручную
- ✅ **Встроенная безопасность** - все токены управляются Clerk
- ✅ **Простая интеграция** - всего несколько хуков
- ✅ **Поддержка множества провайдеров** - легко добавить Apple, Facebook и др.

## Структура кода

### App.js
- `ClerkProvider` оборачивает всё приложение
- `AppContent` использует `useAuth()` для проверки авторизации

### GoogleSignInButton.tsx
- Использует `useOAuth({ strategy: 'oauth_google' })`
- Вызывает `startOAuthFlow()` для начала авторизации
- Активирует сессию через `setActive()`

### ProfileScreen.tsx
- Использует `useAuth()` для получения `signOut`
- Вызывает `signOut()` при выходе

## Дополнительные возможности

### Получение данных пользователя

```typescript
import { useUser } from '@clerk/clerk-expo';

const { user } = useUser();
console.log(user?.emailAddresses[0]?.emailAddress);
console.log(user?.firstName);
console.log(user?.lastName);
```

### Получение токена для API запросов

```typescript
import { useAuth } from '@clerk/clerk-expo';

const { getToken } = useAuth();
const token = await getToken();
// Используйте token для API запросов
```

## Документация

- [Clerk Expo Documentation](https://clerk.com/docs/references/expo/overview)
- [Clerk OAuth Setup](https://clerk.com/docs/authentication/social-connections/oauth)

