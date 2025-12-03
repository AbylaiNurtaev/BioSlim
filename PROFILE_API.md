# 📱 Профиль пользователя

## Интеграция с API

### GET /auth/profile

Загружает полный профиль пользователя с сервера.

### PUT /auth/profile

Обновляет профиль пользователя на сервере.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Ответ:**
```json
{
  "success": true,
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "name": "Иван Петров",
    "gender": "мужской",
    "height": "180",
    "weight": "75",
    "goal": "поддержание веса",
    "targetWeight": "75",
    "activityLevel": "средний",
    "dietType": "всеядное",
    ...
  }
}
```

## Как работает кэширование

### 1. При входе/регистрации
- Автоматически загружается профиль с сервера
- Сохраняется в AsyncStorage для быстрого доступа
- Сохраняется в контексте для использования в приложении

### 2. При запуске приложения
- Загружается токен из AsyncStorage
- Загружается кэшированный профиль (мгновенно)
- Профиль доступен сразу, без задержек

### 3. В ProfileScreen
- Используется `userProfile` из контекста
- Если профиля нет, показывается лоадер
- Автоматически загружается при необходимости

## Использование в коде

### Чтение профиля

```typescript
import { useOnboarding } from '../context/OnboardingContext';

const MyComponent = () => {
  const { 
    userProfile,       // Полный профиль пользователя
    isLoadingProfile,  // Флаг загрузки
    loadUserProfile,   // Загрузить профиль с API
  } = useOnboarding();

  // Доступ к данным
  const userName = userProfile?.name || 'Гость';
  const userWeight = userProfile?.weight;
  
  return (
    <View>
      <Text>{userName}</Text>
    </View>
  );
};
```

### Обновление профиля

```typescript
import { useOnboarding } from '../context/OnboardingContext';

const EditProfile = () => {
  const { updateUserProfile } = useOnboarding();

  const handleSave = async () => {
    const result = await updateUserProfile({
      name: 'Новое имя',
      weight: '80',
      targetWeight: '75'
    });

    if (result.success) {
      Alert.alert('Успех', 'Профиль обновлен');
    } else {
      Alert.alert('Ошибка', result.error);
    }
  };

  return (
    <TouchableOpacity onPress={handleSave}>
      <Text>Сохранить</Text>
    </TouchableOpacity>
  );
};
```

## Преимущества

✅ **Быстрая работа** - профиль загружается один раз  
✅ **Офлайн доступ** - данные доступны из кэша  
✅ **Автоматическая синхронизация** - при логине/регистрации  
✅ **Простое использование** - через контекст  
✅ **Редактирование профиля** - красивый UI с валидацией  
✅ **Автообновление кэша** - данные всегда актуальны  

## Структура данных профиля

```typescript
interface UserProfile {
  id: string;
  email: string;
  name: string;
  picture?: string | null;
  provider: 'local' | 'google';
  gender?: string;
  activityLevel?: string;
  referralSource?: string;
  height?: string;
  weight?: string;
  goal?: string;
  weightFluctuation?: string;
  dietType?: string;
  targetWeight?: string;
  speed?: string;
  createdAt: string;
  updatedAt: string;
}
```

## Экран редактирования профиля

Доступен по маршруту `EditProfile`. Позволяет редактировать:

- 👤 Основная информация (имя, пол)
- 📏 Физические параметры (рост, вес, целевой вес)
- 🎯 Цели и активность (цель, скорость, уровень активности)
- 🍽️ Питание (тип питания, колебания веса)

**Особенности:**
- Отправляет только измененные поля
- Валидация данных
- Красивый UI/UX с чипами выбора
- Мгновенное обновление профиля после сохранения
- Автоматическое обновление кэша


