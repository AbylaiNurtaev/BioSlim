# Настройка Google OAuth с Expo AuthSession

## Почему Expo AuthSession?

Expo AuthSession - это **официальное решение** от Expo для OAuth авторизации, которое:

- ✅ **Работает с Expo Go** (не требует native build)
- ✅ Использует веб-браузер для безопасной авторизации
- ✅ Поддерживает iOS и Android из коробки
- ✅ Соответствует Google OAuth best practices

## Шаг 1: Установка зависимостей

Уже установлено:

```bash
npx expo install expo-auth-session expo-web-browser expo-crypto
```

## Шаг 2: Настройка Google Cloud Console

### 2.1 Создайте проект в Google Cloud Console

1. Перейдите на https://console.cloud.google.com/
2. Создайте новый проект или выберите существующий
3. Перейдите в **APIs & Services** → **Credentials**

### 2.2 Создайте Web Client ID (не iOS!)

**⚠️ ВАЖНО:** Для Expo AuthSession нужен именно **Web application** OAuth Client ID!

1. Нажмите **"Create Credentials"** → **"OAuth client ID"**
2. Выберите **"Web application"** (НЕ iOS!)
3. Заполните:
   - **Name**: Calify Web

### 2.3 Добавьте Authorized redirect URIs

В поле **Authorized redirect URIs** добавьте:

#### Для Expo Go (разработка):

Если у вас **НЕТ** Expo аккаунта:

```
https://auth.expo.io/@anonymous/calify
```

Если у вас **ЕСТЬ** Expo аккаунт (замените `your-username` на ваш username):

```
https://auth.expo.io/@your-username/calify
```

#### Для standalone приложения (production):

```
calify://redirect
```

**Как узнать точный redirect URI:**

1. Запустите приложение (`npx expo start`)
2. Откройте консоль в терминале
3. Найдите строку `Redirect URI: https://auth.expo.io/...`
4. Скопируйте этот URI и добавьте в Google Console

💡 **Совет:** Добавьте ОБА URI (для разработки и production)

## Шаг 3: Обновите код

В `RegisterScreen.js` замените `WEB_CLIENT_ID`:

```javascript
// ВАЖНО: Замените на ваш WEB Client ID из Google Cloud Console
// Для Expo нужен именно Web Client ID, а не iOS!
const WEB_CLIENT_ID = "ВАШ_WEB_CLIENT_ID.apps.googleusercontent.com";
```

**Текущий ID** (замените на свой из Google Console):

```javascript
const WEB_CLIENT_ID =
  "729883005259-e7hu7cu4jisqm2937t2c99bfks9004cc.apps.googleusercontent.com";
```

**Где найти Web Client ID:**

1. Google Cloud Console → APIs & Services → Credentials
2. Найдите OAuth 2.0 Client ID с типом "Web application"
3. Скопируйте Client ID (заканчивается на `.apps.googleusercontent.com`)

## Шаг 4: Настройте бэкенд

Ваш бэкенд уже настроен на endpoint `/auth/google/mobile`, который принимает `idToken`:

```javascript
POST http://localhost:3000/auth/google/mobile
Content-Type: application/json

{
  "idToken": "google_id_token_здесь"
}
```

Бэкенд должен:

1. Получить `idToken`
2. Проверить токен через Google API
3. Создать или найти пользователя
4. Вернуть `access_token` и `user`

## Шаг 5: Перезапустите приложение

После изменения `app.json` (добавлена схема `calify`), нужно перезапустить Metro:

```bash
npx expo start --clear
```

## Как это работает?

1. **Пользователь нажимает "Войти через Google"**
   - Открывается браузер с Google OAuth страницей
2. **Пользователь входит в Google аккаунт**
   - Google показывает запрос разрешений (email, profile)
3. **Google перенаправляет обратно в приложение**
   - Используется схема `calify://redirect`
   - Expo AuthSession перехватывает редирект
4. **Приложение получает id_token**
   - Отправляет на `/auth/google/mobile`
   - Бэкенд проверяет токен и создает сессию
5. **Пользователь авторизован**
   - Сохраняется `access_token` в AsyncStorage

## Проблемы и решения

### Ошибка: "Invalid redirect URI" или "redirect_uri_mismatch"

**Причина:** Redirect URI в коде не совпадает с тем, что добавлено в Google Console

**Решение:**

1. Запустите приложение и посмотрите в консоль: `Redirect URI: https://auth.expo.io/...`
2. Скопируйте ТОЧНЫЙ URI из консоли
3. Добавьте его в Google Cloud Console → Credentials → Web Client → Authorized redirect URIs
4. Подождите 5-10 минут (изменения в Google Console применяются не мгновенно)

### Ошибка: "Invalid Client ID"

**Причина:** Используется неправильный Client ID

**Решение:**

- Убедитесь, что используете **Web Client ID** (не iOS, не Android)
- Client ID должен заканчиваться на `.apps.googleusercontent.com`
- Проверьте, что скопировали Client ID полностью

### Браузер не закрывается после авторизации

**Причина:** Не вызван `WebBrowser.maybeCompleteAuthSession()`

**Решение:**

- Уже добавлено в код: `WebBrowser.maybeCompleteAuthSession();`
- Если проблема остаётся, перезапустите приложение

### Ошибка: "Expo Auth Proxy" или "useProxy error"

**Причина:** Проблемы с Expo Auth Proxy

**Решение:**

- Проверьте интернет-соединение
- Убедитесь, что используете актуальную версию Expo Go
- Попробуйте перезапустить Metro: `npx expo start --clear`

## Тестирование

1. Запустите бэкенд:

   ```bash
   cd backend
   npm start
   ```

2. Запустите Expo:

   ```bash
   cd /Users/alpha/Desktop/calify
   npx expo start
   ```

3. Откройте приложение в Expo Go
4. Нажмите "Войти через Google"
5. Выберите Google аккаунт
6. Разрешите доступ к email и профилю
7. Вы должны быть перенаправлены обратно в приложение

## Логи для отладки

В консоли Expo вы увидите:

```
Redirect URI: https://auth.expo.io/@anonymous/calify
Starting Google Sign In with Expo AuthSession...
Google auth successful, got id_token
Sending id_token to backend...
```

**ВАЖНО:** Первая строка показывает redirect URI, который используется. Скопируйте его и добавьте в Google Console!

Если что-то пошло не так, проверьте:

- ✅ Запущен ли бэкенд на http://localhost:3000
- ✅ Используется ли **Web Client ID** (не iOS!)
- ✅ Добавлен ли **точный** redirect URI из логов в Google Cloud Console
- ✅ Прошло ли 5-10 минут после добавления redirect URI в Google Console

## Дополнительные ресурсы

- [Expo AuthSession документация](https://docs.expo.dev/versions/latest/sdk/auth-session/)
- [Google OAuth для mobile apps](https://developers.google.com/identity/protocols/oauth2/native-app)
- [Google Cloud Console](https://console.cloud.google.com/)
