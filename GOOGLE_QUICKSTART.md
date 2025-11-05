# Google OAuth - Быстрая настройка 🚀

## 1. Узнайте redirect URI

Откройте терминал где запущено `npx expo start` и найдите строку:
```
Redirect URI: https://auth.expo.io/@anonymous/calify
```

Или посмотрите в консоли приложения после запуска.

## 2. Google Cloud Console

1. Зайдите: https://console.cloud.google.com/
2. **APIs & Services** → **Credentials**
3. **Create Credentials** → **OAuth client ID**
4. Выберите **"Web application"** ⚠️ ВАЖНО: именно Web!
5. Name: `Calify Web`
6. **Authorized redirect URIs** - добавьте:
   ```
   https://auth.expo.io/@anonymous/calify
   ```
   (Используйте URI из шага 1!)

7. **Create** → Скопируйте **Client ID**

## 3. Обновите код

Откройте `src/screens/RegisterScreen.js` и замените:

```javascript
const WEB_CLIENT_ID = 'ВАШ_CLIENT_ID.apps.googleusercontent.com';
```

## 4. Перезапустите приложение

```bash
npx expo start --clear
```

## 5. Тестируйте

1. Откройте приложение в Expo Go
2. Нажмите "Войти через Google"
3. Выберите аккаунт Google
4. Готово! 🎉

---

## Возможные проблемы

### "redirect_uri_mismatch"
➡️ Проверьте, что URI в Google Console **точно** совпадает с URI в консоли

### "Invalid Client ID"
➡️ Убедитесь, что создали **Web** OAuth Client (не iOS!)

### Изменения не применяются
➡️ Подождите 5-10 минут после добавления URI в Google Console

---

**Полная документация:** `GOOGLE_SETUP.md`

