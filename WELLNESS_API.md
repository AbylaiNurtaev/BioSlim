# 😴 Wellness API - Интеграция

## Что реализовано

### API Endpoints

- `POST /wellness/log` - Создать/обновить запись за день
- `GET /wellness/log/:date` - Получить запись за конкретный день
- `GET /wellness/recent?limit=7` - Получить последние записи

### Функционал

✅ **Автозагрузка данных** - При открытии экрана загружаются данные за сегодня  
✅ **Сохранение на сервере** - Данные сохраняются через API  
✅ **Скроллинг** - Экран полностью прокручивается  
✅ **Рекомендации** - Динамические рекомендации на основе показателей  
✅ **Валидация** - Конвертация числовых значений в текстовые для API  

## Структура данных

### Отправка на сервер

```typescript
{
  date: '2025-11-06',           // YYYY-MM-DD (сегодня)
  sleepHours: '7.5',            // Часы сна (число → строка)
  stressLevel: 'низкий'         // 1-3 = низкий, 4-6 = средний, 7-10 = высокий
}
```

### Получение с сервера

```typescript
{
  _id: '507f1f77bcf86cd799439011',
  userId: '507f1f77bcf86cd799439012',
  date: '2025-11-06T00:00:00.000Z',
  sleepHours: '7.5',
  stressLevel: 'низкий',
  notes: '',
  createdAt: '2025-11-06T10:30:00.000Z',
  updatedAt: '2025-11-06T10:30:00.000Z'
}
```

## Логика конвертации

### Стресс (числовой → текстовый)

```typescript
const convertStressLevelToText = (level: number) => {
  if (level <= 3) return 'низкий';   // 1-3
  if (level <= 6) return 'средний';  // 4-6
  return 'высокий';                   // 7-10
};
```

### Стресс (текстовый → числовой)

```typescript
const stressMap = {
  'низкий': 2,
  'средний': 5,
  'высокий': 8,
};
```

## Использование

```typescript
import { apiService } from '../services/api';
import { useOnboarding } from '../context/OnboardingContext';

const MyComponent = () => {
  const { authToken } = useOnboarding();

  // Загрузить данные за сегодня
  const loadToday = async () => {
    const date = new Date().toISOString().split('T')[0];
    const result = await apiService.getWellnessByDate(authToken, date);
    
    if (result.success && result.data) {
      setSleepHours(parseFloat(result.data.sleepHours));
      // ...
    }
  };

  // Сохранить данные
  const save = async () => {
    const result = await apiService.logWellness(authToken, {
      date: '2025-11-06',
      sleepHours: '7.5',
      stressLevel: 'низкий'
    });

    if (result.success) {
      Alert.alert('Сохранено!');
    }
  };
};
```

## Рекомендации

Система автоматически генерирует рекомендации на основе показателей:

- **Мало сна (<7ч)**: увеличить белок, больше спать
- **Высокий стресс (>6)**: медитация, клетчатка, магний
- **Мало сна + высокий стресс**: снизить интенсивность тренировок
- **Хорошие показатели**: можно увеличить нагрузку

## UI/UX

- 📱 Полностью прокручиваемый экран
- 🎨 Динамические цветовые индикаторы (зеленый/желтый/красный)
- ⏳ Лоадер при загрузке данных
- 💾 Индикатор сохранения
- ✅ Алерт с рекомендациями после сохранения

## Для графика в профиле

В будущем можно использовать:

```typescript
// Получить данные за последние 7 дней
const result = await apiService.getRecentWellness(authToken, 7);

// result.data будет массив записей для построения графика
result.data.map(log => ({
  date: log.date,
  sleep: parseFloat(log.sleepHours),
  stress: log.stressLevel
}));
```

