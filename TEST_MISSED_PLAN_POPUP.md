# 🧪 Тестирование попапа о пропущенном плане

## Способ 1: Временный тестовый код (быстрый способ)

Добавьте временный код в `NotesScreen.tsx` для принудительного показа попапа:

```typescript
// В useEffect для проверки попапа (около строки 530)
useEffect(() => {
  const checkMissedPlan = async () => {
    // ВРЕМЕННЫЙ КОД ДЛЯ ТЕСТИРОВАНИЯ - УДАЛИТЬ ПОСЛЕ ПРОВЕРКИ
    if (__DEV__ && authToken && userProfile) {
      // Принудительно показываем попап для тестирования
      const testDateKey = new Date().toISOString().split('T')[0]; // Сегодняшняя дата
      setMissedPlanDateKey(testDateKey);
      setShowMissedPlanPopup(true);
      setHasCheckedMissedPlan(true);
      return; // Прерываем выполнение, чтобы не проверять реальные данные
    }
    // КОНЕЦ ВРЕМЕННОГО КОДА
    
    if (hasCheckedMissedPlan || !authToken || !userProfile) {
      return;
    }

    try {
      if (userProfile.hasMissedPlanPopup === true && userProfile.missedPlanDateKey) {
        console.log('📋 Missed plan detected:', userProfile.missedPlanDateKey);
        setMissedPlanDateKey(userProfile.missedPlanDateKey);
        setShowMissedPlanPopup(true);
      }
      setHasCheckedMissedPlan(true);
    } catch (error) {
      console.error('Error checking missed plan:', error);
      setHasCheckedMissedPlan(true);
    }
  };

  if (authToken && userProfile && !hasCheckedMissedPlan) {
    checkMissedPlan();
  }
}, [authToken, userProfile, hasCheckedMissedPlan]);
```

## Способ 2: Установка через бэкенд API

### Через curl (если бэкенд поддерживает прямое обновление):

```bash
# Получите access_token из логов приложения или AsyncStorage
# Затем обновите профиль пользователя:

curl -X PUT https://your-api-url/auth/profile \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "hasMissedPlanPopup": true,
    "missedPlanDateKey": "2025-01-15"
  }'
```

### Через MongoDB (если используется):

```javascript
// В MongoDB shell или через MongoDB Compass
db.users.updateOne(
  { email: "your-test-email@example.com" },
  { 
    $set: { 
      hasMissedPlanPopup: true,
      missedPlanDateKey: "2025-01-15"
    }
  }
)
```

## Способ 3: Вручную через AsyncStorage (временное решение)

Добавьте временную кнопку для тестирования в `NotesScreen.tsx`:

```typescript
// В компоненте NotesScreen, добавьте кнопку для тестирования (только в DEV режиме)
{__DEV__ && (
  <TouchableOpacity
    style={{
      position: 'absolute',
      bottom: 100,
      right: 20,
      backgroundColor: '#F97316',
      padding: 12,
      borderRadius: 8,
      zIndex: 9999,
    }}
    onPress={() => {
      const testDate = new Date();
      testDate.setDate(testDate.getDate() - 1); // Вчерашняя дата
      const testDateKey = testDate.toISOString().split('T')[0];
      setMissedPlanDateKey(testDateKey);
      setShowMissedPlanPopup(true);
    }}
  >
    <Text style={{ color: '#FFF', fontWeight: 'bold' }}>TEST POPUP</Text>
  </TouchableOpacity>
)}
```

## Способ 4: Через консоль разработчика

В React Native Debugger или через `console.log`, проверьте:

1. Откройте консоль разработчика
2. Проверьте логи при загрузке профиля:
   ```
   📋 Missed plan detected: 2025-01-15
   ```
3. Если логи есть, но попап не показывается, проверьте:
   - `showMissedPlanPopup` должен быть `true`
   - `missedPlanDateKey` должен быть установлен

## Способ 5: Симуляция через мок данных

Временно измените `loadUserProfile` в `OnboardingContext.js`:

```javascript
// В loadUserProfile, после загрузки профиля:
if (response.success && response.data && response.data.user) {
  const profile = response.data.user;
  
  // ВРЕМЕННЫЙ КОД ДЛЯ ТЕСТИРОВАНИЯ
  if (__DEV__) {
    profile.hasMissedPlanPopup = true;
    profile.missedPlanDateKey = new Date().toISOString().split('T')[0];
  }
  // КОНЕЦ ВРЕМЕННОГО КОДА
  
  setUserProfile(profile);
  // ... остальной код
}
```

## ✅ Чеклист проверки

- [ ] Попап появляется при загрузке экрана Notes
- [ ] Попап показывает правильную дату
- [ ] Кнопка "Понятно" закрывает попап
- [ ] После закрытия попап не появляется снова
- [ ] В консоли есть логи: `📋 Missed plan detected` и `✅ Missed plan acknowledged`
- [ ] После подтверждения `hasMissedPlanPopup` становится `false` на сервере

## 🔍 Отладка

Если попап не показывается, проверьте:

1. **В консоли:**
   ```javascript
   console.log('User profile:', userProfile);
   console.log('hasMissedPlanPopup:', userProfile?.hasMissedPlanPopup);
   console.log('missedPlanDateKey:', userProfile?.missedPlanDateKey);
   ```

2. **Проверьте состояние:**
   ```javascript
   console.log('showMissedPlanPopup:', showMissedPlanPopup);
   console.log('missedPlanDateKey state:', missedPlanDateKey);
   console.log('hasCheckedMissedPlan:', hasCheckedMissedPlan);
   ```

3. **Убедитесь, что попап рендерится:**
   Проверьте, что компонент `MissedPlanPopup` находится в JSX и условие `{missedPlanDateKey && ...}` выполняется.

## 🧹 После тестирования

**ВАЖНО:** Удалите весь временный тестовый код перед коммитом!

