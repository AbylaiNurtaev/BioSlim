# 🐛 Инструкция по отладке проблем

## Проблема: Приложение крашится при регистрации

### ✅ Что было исправлено:

1. **Добавлено детальное логирование** на всех уровнях:

   - SignUpScreen - логирование процесса регистрации
   - OnboardingContext - проверка данных перед отправкой
   - API Service - логирование запросов и ответов

2. **Добавлена защита от краша**:

   - Проверка на null/undefined результатов
   - Обработка всех возможных ошибок
   - Информативные сообщения об ошибках

3. **Улучшена обработка ошибок**:
   - Специальная обработка сетевых ошибок
   - Проверка формата ответа от сервера
   - Детальные сообщения для пользователя

## 📊 Как смотреть логи

### В терминале (где запущен Expo):

```bash
# Логи уже отображаются в терминале где вы запустили:
npx expo start --clear
```

### В браузере (Expo DevTools):

1. Откройте терминал где запущен Expo
2. Нажмите `j` для открытия DevTools в браузере
3. Перейдите на вкладку "Logs"

### В консоли браузера (Chrome DevTools):

1. Откройте DevTools в браузере где открыт Expo
2. Перейдите на вкладку "Console"
3. Смотрите логи в реальном времени

### На устройстве (React Native Debugger):

```bash
# Установите React Native Debugger
brew install --cask react-native-debugger

# Запустите
open "rndebugger://set-debugger-loc?host=localhost&port=8081"
```

## 🔍 Что искать в логах

### При нажатии "Создать аккаунт" должны появиться логи:

```
Starting registration...
registerUser called with userData: { email: "...", name: "...", hasPassword: true }
Sending registration data: { email: "...", password: "...", name: "..." }
API Request: { url: "http://localhost:3000/auth/register", method: "POST", hasBody: true }
API Response status: 201
API Response data: { access_token: "...", user: {...} }
Registration result: { success: true, data: {...} }
```

### Если что-то не так, увидите:

#### Бэкенд не запущен:

```
API Exception: Network request failed
Error: Не удалось подключиться к серверу. Проверьте, что бэкенд запущен на http://localhost:3000
```

#### Email уже существует:

```
API Response status: 409
API Error response: Email уже существует
Registration error: ...
```

#### Пустые поля:

```
Missing required fields: ["email"]
```

## 🛠️ Шаги по отладке

### Шаг 1: Проверьте бэкенд

```bash
# Проверьте, что бэкенд запущен
curl http://localhost:3000/auth/register

# Должен вернуть 400 или подобное (не 404)
```

### Шаг 2: Попробуйте зарегистрироваться

1. Откройте приложение
2. Нажмите "Войти по паролю" → "Зарегистрироваться"
3. Заполните поля:
   - Имя: `Test User`
   - Email: `test@example.com`
   - Пароль: `test123`
   - Подтверждение: `test123`
4. Нажмите "Создать аккаунт"

### Шаг 3: Смотрите логи в терминале

Сразу после нажатия кнопки должны появиться логи

### Шаг 4: Если всё ещё крашится

#### А) Проверьте Metro Bundler

```bash
# Остановите текущий процесс
pkill -f "expo start"

# Очистите кеш полностью
rm -rf node_modules/.cache
rm -rf .expo

# Перезапустите
npx expo start --clear
```

#### Б) Проверьте версию Node.js

```bash
node --version
# Должно быть >= 18.20.4
```

#### В) Переустановите зависимости

```bash
rm -rf node_modules
npm install
npx expo start --clear
```

## 🧪 Тестовые данные

### Используйте разные email для тестирования:

```
test1@example.com
test2@example.com
test3@example.com
```

## ⚠️ Частые проблемы

### 1. "Network request failed"

**Причина:** Бэкенд не запущен или недоступен  
**Решение:**

```bash
# Проверьте бэкенд
curl http://localhost:3000/auth/register

# Если не отвечает - запустите:
cd /path/to/backend
npm run start:dev
```

### 2. "Response is null or undefined"

**Причина:** Бэкенд вернул некорректный формат  
**Решение:** Проверьте, что бэкенд возвращает правильный формат:

```json
{
  "access_token": "...",
  "user": {
    "id": "...",
    "email": "...",
    "name": "..."
  }
}
```

### 3. "Email уже существует"

**Причина:** Такой email уже зарегистрирован  
**Решение:**

- Используйте другой email
- Или удалите пользователя из базы данных

### 4. Приложение крашится без логов

**Причина:** Ошибка до загрузки JavaScript  
**Решение:**

```bash
# Очистите всё
rm -rf node_modules
rm -rf .expo
npm install
npx expo start --clear
```

## 📱 Тестирование на реальном устройстве

### Если используете реальное устройство:

#### Вариант 1: Используйте ngrok

```bash
# Установите ngrok
brew install ngrok

# Запустите туннель
ngrok http 3000

# Скопируйте URL (например, https://abc123.ngrok.io)
# Обновите src/config/api.ts:
export const API_URL = __DEV__ ? 'https://abc123.ngrok.io' : '...';
```

#### Вариант 2: Используйте IP адрес компьютера

```bash
# Узнайте IP адрес
ifconfig | grep "inet " | grep -v 127.0.0.1

# Обновите src/config/api.ts:
export const API_URL = __DEV__ ? 'http://192.168.1.X:3000' : '...';

# Настройте бэкенд на прослушивание всех интерфейсов
# В main.ts или app.js:
await app.listen(3000, '0.0.0.0');
```

## 🎯 Чеклист перед тестированием

- [ ] Бэкенд запущен на http://localhost:3000
- [ ] Можно сделать curl http://localhost:3000/auth/register
- [ ] Expo запущен с --clear
- [ ] Консоль открыта для просмотра логов
- [ ] Используется уникальный email
- [ ] Пароль минимум 6 символов

## 💡 Если всё равно не работает

### Соберите информацию и отправьте:

1. **Логи из терминала** (скопируйте весь вывод)
2. **Версии:**
   ```bash
   node --version
   npm --version
   npx expo --version
   ```
3. **Что вы делали** (пошагово)
4. **Что увидели** (скриншот ошибки)

### Временное решение (без бэкенда):

Если нужно протестировать UI без бэкенда, можете временно закомментировать вызов API:

```typescript
// В SignUpScreen.tsx, строка ~102
// const result = await registerUser();

// Временно замените на:
const result = {
  success: true,
  data: {
    access_token: "fake-token",
    user: { id: "1", email, name },
  },
};
```

⚠️ **Не забудьте вернуть обратно для продакшена!**
