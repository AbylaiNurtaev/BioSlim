# 🔧 Диагностика ошибки "400: invalid_request"

## Причина ошибки

Эта ошибка от **Google OAuth** (фронт), НЕ от вашего бэкенда. Google отклоняет OAuth запрос из-за неправильных параметров.

## ✅ Чеклист для исправления

### 1. Проверьте redirect URI в консоли

Запустите приложение и найдите в терминале:
```
🔗 Redirect URI: https://auth.expo.io/@anonymous/calify
📱 Добавьте этот URI в Google Console: Authorized redirect URIs
```

**Скопируйте ТОЧНЫЙ URI** из консоли!

### 2. Проверьте Google Cloud Console

1. Откройте: https://console.cloud.google.com/apis/credentials
2. Найдите OAuth 2.0 Client ID: `729883005259-ek7ffreo16511vqqbu3gojuvqvi3o66l`
3. Нажмите на него (карандаш/edit)
4. Проверьте:

#### ✅ Application type
Должно быть: **Web application** (НЕ iOS, НЕ Android!)

#### ✅ Authorized redirect URIs
Должен быть добавлен ТОЧНЫЙ URI из консоли:
```
https://auth.expo.io/@anonymous/calify
```

⚠️ **ВАЖНО:** URI должен совпадать **ПОЛНОСТЬЮ**:
- Правильно: `https://auth.expo.io/@anonymous/calify`
- Неправильно: `https://auth.expo.io/@anonymous/calify/`  (лишний слеш)
- Неправильно: `calify://redirect` (это для standalone app)

### 3. Сохраните и подождите

1. Нажмите **"Save"** в Google Console
2. Подождите **5-10 минут** (изменения применяются не мгновенно!)
3. Перезапустите приложение: `npx expo start --clear`

### 4. Попробуйте снова

1. Откройте приложение в Expo Go
2. Нажмите "Войти через Google"
3. Смотрите логи в терминале - теперь должны быть более подробные сообщения

## 📋 Дополнительные проверки

### Проверка Client ID

В `src/screens/RegisterScreen.js` проверьте:
```javascript
const WEB_CLIENT_ID = '729883005259-ek7ffreo16511vqqbu3gojuvqvi3o66l.apps.googleusercontent.com';
```

- ✅ Должен заканчиваться на `.apps.googleusercontent.com`
- ✅ Должен совпадать с Client ID в Google Console
- ✅ Это должен быть **Web Client ID** (не iOS!)

### Проверка в Google Console

В Google Cloud Console должно быть:
- ✅ APIs & Services → **OAuth consent screen** настроен
- ✅ Test users добавлены (если статус "Testing")
- ✅ Scopes включают: email, profile, openid

## 🐛 Логи для отладки

При нажатии на кнопку "Войти через Google" вы должны увидеть:

### Успешный сценарий:
```
🔗 Redirect URI: https://auth.expo.io/@anonymous/calify
Starting Google Sign In with Expo AuthSession...
✅ Google auth successful
✅ Got id_token
Sending id_token to backend...
```

### Если ошибка:
```
❌ Google auth error: [описание ошибки]
Error params: { error: 'invalid_request', error_description: '...' }
```

Скопируйте `error_description` - это укажет на конкретную проблему!

## 🔄 Альтернативное решение

Если ничего не помогает, попробуйте создать **новый** Web OAuth Client:

1. Google Console → APIs & Services → Credentials
2. **Create Credentials** → **OAuth client ID**
3. Type: **Web application**
4. Name: `Calify Web New`
5. Authorized redirect URIs: добавьте URI из консоли
6. **Create**
7. Скопируйте новый Client ID в код

## ❓ Частые ошибки

### "redirect_uri_mismatch"
➡️ URI в коде не совпадает с Google Console

### "invalid_client"
➡️ Неправильный Client ID или используется iOS вместо Web

### "access_denied"
➡️ Пользователь не добавлен в Test users (если OAuth consent screen в режиме Testing)

## 📞 Если ничего не помогло

1. Покажите логи из терминала (с эмодзи)
2. Покажите скриншот Google Console (Authorized redirect URIs)
3. Покажите значение `WEB_CLIENT_ID` из кода

---

**Обновленная документация:** `GOOGLE_SETUP.md`

