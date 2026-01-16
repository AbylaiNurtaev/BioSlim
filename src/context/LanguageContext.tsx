import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Language = 'ru' | 'en' | 'kz';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  t: (key: string) => string | string[];
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};

// Переводы
const translations = {
  ru: {
    welcome: {
      title: 'BioSlim',
      subtitle: 'Ваш персональный помощник\nв достижении целей',
      feature1: 'Отслеживание калорий',
      feature2: 'План тренировок',
      feature3: 'Достижение целей',
      startButton: 'Начать',
      loginText: 'Уже есть аккаунт? ',
      loginLink: 'Войдите',
    },
    name: {
      title: 'Как вас зовут?',
      subtitle: 'Мы хотим узнать вас лучше',
      placeholder: 'Введите ваше имя',
      nextButton: 'Далее',
    },
    age: {
      title: 'Сколько вам лет?',
      subtitle: 'Это поможет нам составить персонализированную программу',
      unit: 'лет',
      continue: 'Продолжить',
    },
    niceToMeetYou: {
      greeting: 'Приятно познакомиться,',
    },
    genderTheme: {
      great: 'Отлично!',
      willSetup: 'Мы настроим вашу тему на ',
      male: 'мужскую',
      female: 'женскую',
    },
    language: {
      select: 'Выберите язык',
      russian: 'Русский',
      english: 'English',
      kazakh: 'Қазақша',
    },
    returningUser: {
      title: 'Вы уже пользовались BioSlim?',
      subtitle: 'Если у вас уже был аккаунт — войдите. Если вы впервые — продолжим регистрацию.',
      yesButton: 'Да, у меня уже есть аккаунт',
      noButton: 'Нет, я впервые',
    },
    auth: {
      accountExistsTitle: 'Аккаунт уже существует',
      accountExistsMessage: 'У вас уже есть аккаунт с этим email. Вы можете использовать существующий аккаунт или заменить его данными из нового входа.',
      useExistingAccount: 'Использовать существующий аккаунт',
      replaceWithNewData: 'Заменить данными из нового входа',
      googleAccountLinked: 'Этот Google аккаунт уже привязан к профилю. Войти в него?',
      login: 'Войти',
      cancel: 'Отмена',
      errorLogin: 'Ошибка входа',
      errorReplace: 'Ошибка замены данных аккаунта',
    },
    gender: {
      title: 'Выберите ваш пол',
      subtitle: 'Это поможет нам составить персонализированную программу',
      male: 'Мужской',
      maleLabel: 'Парень',
      maleSubtitle: 'Программа для мужчин',
      female: 'Женский',
      femaleLabel: 'Девушка',
      femaleSubtitle: 'Программа для женщин',
      info: '💡 Вы сможете изменить эти данные позже в настройках',
    },
    caloriesMode: {
      description: 'Создаём вашу персональную программу трансформации тела',
    },
    goalTime: {
      title: 'Для того, чтобы достичь вашей цели понадобится',
      days: 'дней',
      description: 'При соблюдении рекомендаций приложения вы достигнете желаемого результата',
    },
    saveData: {
      message: 'Теперь давайте сохраним ваши данные',
      processing: 'Пожалуйста, подождите...',
    },
    subscription: {
      title: 'Разблокируйте все возможности',
      subtitle: 'Получите полный доступ ко всем функциям приложения',
      monthly: 'Месячная',
      yearly: 'Годовая',
      perMonth: 'в месяц',
      perYear: 'в год',
      recommended: 'Рекомендуется',
      save: 'Экономия',
      subscribe: 'Подписаться',
      skip: 'Пропустить',
      continue: 'Продолжить',
      loading: 'Загрузка...',
      error: 'Ошибка',
      success: 'Успешно',
      successMessage: 'Подписка активирована! Теперь у вас есть доступ ко всем функциям.',
      initError: 'Не удалось инициализировать систему подписок. Вы можете продолжить без подписки.',
      purchaseError: 'Не удалось завершить покупку. Пожалуйста, попробуйте еще раз.',
      processingError: 'Ошибка при обработке покупки. Пожалуйста, обратитесь в поддержку.',
      productNotFound: 'Продукт не найден. Пожалуйста, попробуйте позже.',
      terms: 'Подписка будет автоматически продлеваться, если не отменить её за 24 часа до окончания периода. Оплата будет списана с вашего аккаунта iTunes/Google Play.',
      feature1: 'Неограниченное отслеживание калорий и макронутриентов',
      feature2: 'Персональные планы тренировок и питания',
      feature3: 'Расширенная аналитика и статистика',
      feature4: 'Приоритетная поддержка и обновления',
    },
    nutrition: {
      caloriesLabel: 'Вам нужно употреблять',
      caloriesUnit: 'ккал',
      caloriesDescription: 'в день для достижения вашей цели',
      macrosLabel: 'Ваши макронутриенты',
      proteins: 'Белки',
      proteinsUnit: 'г',
      carbs: 'Углеводы',
      carbsUnit: 'г',
      fats: 'Жиры',
      fatsUnit: 'г',
      macrosDescription: 'в день для оптимального результата',
      waterLabel: 'Вам нужно пить',
      waterUnit: 'мл',
      waterDescription: 'воды в день для поддержания здоровья',
      continue: 'Продолжить',
      summary: 'Сводка за день',
      startDay: 'Начните день,',
      addFirstMeal: 'добавьте первый приём пищи',
      remaining: 'Осталось',
      meals: 'Приёмы пищи',
      noRecords: 'Нет записей. Добавьте блюдо для этого приёма пищи.',
      portion: 'Порция',
      recipesFromProducts: 'Рецепты из ваших продуктов',
      recipesSubtitle: 'Сфотографируйте продукты, и мы подберём идеи блюд под вашу цель.',
      recipesFromProductsTitle: 'Рецепты из ваших продуктов',
      recipesFromProductsSubtitle:
        'Сфотографируйте продукты или загрузите фото — мы подберём рецепты, которые идеально подойдут под вашу цель и питание.',
    },
    workoutActivity: {
      title: 'Уровень активности',
      subtitle: 'Сколько раз в неделю вы занимаетесь спортом?',
      none: 'Не тренируюсь',
      noneDesc: 'Начинаем с нуля',
      low: '1-2 раза в неделю',
      lowDesc: 'Легкая активность',
      medium: '3-4 раза в неделю',
      mediumDesc: 'Средняя активность',
      high: '5+ раз в неделю',
      highDesc: 'Высокая активность',
      info: '💡 Это влияет на расчет вашей дневной нормы калорий',
    },
    source: {
      title: 'Откуда вы о нас узнали?',
      subtitle: 'Это поможет нам стать лучше для вас',
      instagram: 'Instagram',
      instagramDesc: 'Социальная сеть',
      tiktok: 'TikTok',
      tiktokDesc: 'Короткие видео',
      youtube: 'YouTube',
      youtubeDesc: 'Видео платформа',
      friend: 'От друзей',
      friendDesc: 'Рекомендация',
      search: 'Поиск в Google',
      searchDesc: 'Поисковая система',
      other: 'Другое',
      otherDesc: 'Другой источник',
      info: '🙏 Спасибо за ваш отзыв! Мы ценим каждого пользователя',
    },
    heightWeight: {
      title: 'Ваши параметры',
      subtitle: 'Введите текущий рост и вес для точного расчета',
      height: 'Рост',
      weight: 'Вес',
      heightPlaceholder: '170',
      weightPlaceholder: '70',
      heightUnit: 'см',
      weightUnit: 'кг',
      cmUnit: 'см',
      kgUnit: 'кг',
      bmiLabel: 'Ваш индекс массы тела (BMI)',
      bmiSubtitle: 'Это поможет нам лучше понять ваше состояние',
      bmiInfo: 'Индекс массы тела помогает оценить соответствие веса росту',
      underweight: 'Недостаточный вес',
      normal: 'Нормальный вес',
      overweight: 'Избыточный вес',
      obesity: 'Ожирение',
      info: 'Эти данные нужны для расчета вашей базовой нормы калорий и персонализированных рекомендаций',
      continue: 'Продолжить',
    },
    goal: {
      title: 'Ваша главная цель',
      subtitle: 'Выберите направление для персонализированной программы',
      lose: 'Похудеть',
      loseDesc: 'Снизить процент жира',
      loseBenefit1: 'Дефицит калорий',
      loseBenefit2: 'Жиросжигающие тренировки',
      loseBenefit3: 'Контроль макронутриентов',
      gain: 'Набрать массу',
      gainDesc: 'Увеличить мышечную массу',
      gainBenefit1: 'Профицит калорий',
      gainBenefit2: 'Силовые тренировки',
      gainBenefit3: 'Увеличение белка',
      maintain: 'Поддерживать форму',
      maintainDesc: 'Сохранить текущий вес',
      maintainBenefit1: 'Баланс калорий',
      maintainBenefit2: 'Регулярные тренировки',
      maintainBenefit3: 'Здоровое питание',
      info: 'Не беспокойтесь! Вы сможете изменить цель в любой момент в настройках',
    },
    targetWeight: {
      titleLose: 'До какого веса хотите похудеть?',
      titleGain: 'До какого веса хотите набрать?',
      titleMaintain: 'Какой ваш целевой вес?',
      subtitle: 'Установите реалистичную цель',
      placeholder: '65',
      next: 'Далее',
      errorEmpty: 'Введите целевой вес',
      errorInvalid: 'Введите корректное значение',
      errorLowerThanCurrent: 'Целевой вес должен быть меньше текущего',
      errorHigherThanCurrent: 'Целевой вес должен быть больше текущего',
    },
    speed: {
      titleLose: 'Скорость похудения',
      subtitleLose: 'Выберите темп снижения веса',
      titleGain: 'Скорость набора массы',
      subtitleGain: 'Выберите темп увеличения веса',
      titleMaintain: 'Поддержание формы',
      subtitleMaintain: 'Выберите допустимые колебания веса',
      slow: 'Медленно',
      slowSubtitle: 'Комфортный темп',
      slowChange: '±0.25 кг',
      moderate: 'Умеренно',
      moderateSubtitle: 'Оптимальный баланс',
      moderateChange: '±0.5 кг',
      fast: 'Быстро',
      fastSubtitle: 'Интенсивный подход',
      fastChange: '±0.75 кг',
      weekly: 'в неделю',
      recommendation: 'Рекомендация эксперта',
      tipLose: 'Рекомендуем умеренный темп для устойчивых результатов без вреда здоровью',
      tipGain: 'Медленный набор массы обеспечивает больше мышц и меньше жира',
      tipMaintain: 'Небольшие колебания веса — это нормально при поддержании формы',
      info: 'Выбранный темп влияет на ваш ежедневный план питания и тренировок',
    },
    diet: {
      title: 'Ваш тип питания',
      subtitle: 'Выберите стиль питания для персонализированных рецептов',
      classic: 'Сбалансированное питание',
      classicDesc: 'Разнообразный рацион без ограничений',
      classicTags: ['Мясо', 'Рыба', 'Овощи', 'Фрукты'],
      vegetarian: 'Вегетарианство',
      vegetarianDesc: 'Без мяса и рыбы',
      vegetarianTags: ['Яйца', 'Молочные', 'Овощи', 'Зерновые'],
      vegan: 'Веганство',
      veganDesc: 'Только растительная пища',
      veganTags: ['Растения', 'Орехи', 'Злаки', 'Бобовые'],
      keto: 'Кето-диета',
      ketoDesc: 'Низкоуглеводное питание',
      ketoTags: ['Жиры', 'Белки', 'Низкие углеводы'],
      paleo: 'Палео',
      paleoDesc: 'Питание как у предков',
      paleoTags: ['Мясо', 'Овощи', 'Орехи', 'Семена'],
      mediterranean: 'Средиземноморская',
      mediterraneanDesc: 'Рыба, оливковое масло, овощи',
      mediterraneanTags: ['Рыба', 'Оливковое масло', 'Овощи'],
      other: 'Другое',
      otherDesc: 'Индивидуальный план питания',
      otherTags: ['Свой подход', 'Персонализация'],
      info: 'Мы подберем рецепты и макронутриенты согласно вашему стилю питания',
    },
    activityLevel: {
      title: 'Насколько вы активны?',
      subtitle: 'Это поможет нам рассчитать вашу дневную норму калорий',
      low: 'Низкая активность',
      lowDesc: 'Сидячий образ жизни, мало движения',
      moderate: 'Умеренная активность',
      moderateDesc: 'Лёгкие упражнения 1-3 раза в неделю',
      high: 'Высокая активность',
      highDesc: 'Умеренные упражнения 3-5 раз в неделю',
      veryHigh: 'Очень высокая активность',
      veryHighDesc: 'Интенсивные упражнения 6-7 раз в неделю',
    },
    results: {
      title: 'Ваш план готов!',
      subtitle: 'На основе ваших данных мы создали индивидуальный план',
      currentWeight: 'Ваш текущий вес',
      targetWeight: 'Целевой вес',
      dailyCalories: 'Дневная норма калорий',
      workoutsPerWeek: 'Тренировки в неделю',
      successStories: 'Истории успеха наших пользователей',
      story1: '"За 3 месяца я сбросил 12 кг и чувствую себя потрясающе! Приложение помогло мне контролировать калории и достичь своей цели."',
      author1: '- Алексей, -12 кг',
      story2: '"Я всегда мечтала быть в форме. С этим приложением я набрала здоровый вес и мышечную массу!"',
      author2: '- Мария, +8 кг',
      saveContinue: 'Сохранить и продолжить',
      continueRegister: 'Продолжить к регистрации',
      weightUnit: 'кг',
      kcalUnit: 'ккал',
    },
    signup: {
      title: 'Введите номер телефона',
      subtitle: 'Мы отправим вам код подтверждения',
      phoneLabel: 'Номер телефона',
      phonePlaceholder: '+7 (999) 123-45-67',
      phoneError: 'Введите номер телефона',
      phoneErrorFormat: 'Некорректный формат номера телефона',
      getCode: 'Получить код',
      sending: 'Отправка...',
      googleSignUp: 'Зарегистрироваться через Google',
      appleSignUp: 'Зарегистрироваться с Apple ID',
    },
    googleLoading: {
      creatingAccount: 'Создаем ваш аккаунт...',
      loadingData: 'Загружаем данные...',
      pleaseWait: 'Пожалуйста, подождите',
      almostReady: 'Почти готово',
    },
    verification: {
      title: 'Введите код',
      subtitle: 'Мы отправили код подтверждения на WhatsApp',
      confirm: 'Подтвердить',
      checking: 'Проверка...',
      codeError: 'Введите 6-значный код',
      codeInvalid: 'Неверный код',
      codeInvalidDesc: 'Проверьте код и попробуйте снова',
      resendText: 'Не получили код? ',
      resendLink: 'Отправить снова',
      resendCooldown: 'Отправить снова через',
      resendCooldownSeconds: 'c',
      resendError: 'Не удалось отправить код повторно.',
      registrationError: 'Ошибка регистрации',
      registrationErrorDesc: 'Не удалось создать аккаунт',
      loginError: 'Ошибка входа',
      loginErrorDesc: 'Не удалось войти в аккаунт',
      verifyError: 'Произошла ошибка при проверке кода',
    },
    login: {
      title: 'С возвращением!',
      subtitle: 'Войдите в аккаунт, чтобы продолжить свой путь',
      phoneLabel: 'Номер телефона',
      phonePlaceholder: '+7 (999) 123-45-67',
      phoneError: 'Введите номер телефона',
      phoneErrorFormat: 'Некорректный формат номера телефона',
      loginButton: 'Войти',
      loggingIn: 'Вход...',
      noAccount: 'Нет аккаунта? ',
      register: 'Зарегистрироваться',
      whatsappError: 'Не удалось отправить код через WhatsApp. Проверьте настройки API.',
      codeError: 'Сервер не вернул код подтверждения. Попробуйте позже.',
      connectionError: 'Произошла ошибка при подготовке входа. Проверьте подключение к интернету.',
      or: 'или',
      googleSignIn: 'Войти через Google',
      appleSignIn: 'Войти с Apple ID',
    },
    profile: {
      tabMe: 'Я',
      tabFriends: 'Друзья',
      languageSubtitle: 'Выберите комфортный язык интерфейса',
      goal: 'Цель',
      stability: 'Стабильность',
      stats: 'Статистика',
      weightProgress: 'Прогресс веса',
      weightProgressSubtitle: 'Держим курс на план и корректируемся вовремя.',
      previousWeight: 'Предыдущий вес',
      currentWeight: 'Текущий вес',
      remaining: 'Осталось',
      target: 'Цель',
      start: 'Старт',
      updateWeight: 'Обновить вес',
      newWeight: 'Новый вес',
      bodyTransform: 'Трансформация тела',
      bodyTransformSubtitle: 'AI покажет, как будет выглядеть ваш результат.',
      parameters: 'Параметры',
      personalData: 'Личные данные',
      height: 'Рост',
      gender: 'Пол',
      activity: 'Активность',
      nutrition: 'Питание',
      editData: 'Редактировать данные',
      logout: 'Выйти из аккаунта',
      logoutConfirm: 'Выход',
      logoutConfirmText: 'Вы уверены, что хотите выйти?',
      cancel: 'Отмена',
      logoutButton: 'Выйти',
      deleteAccount: 'Удалить аккаунт',
      deleteAccountConfirm: 'Удаление аккаунта',
      deleteAccountConfirmText: 'Вы уверены, что хотите удалить свой аккаунт? Это действие необратимо, все ваши данные будут удалены навсегда.',
      deleteAccountButton: 'Удалить',
      friendsProgress: 'Прогресс друзей',
      friendsProgressSubtitle: 'Поддерживайте друг друга и следите за активностью команды.',
      inviteFriends: 'Пригласить друзей',
      inviteFriendsSubtitle: 'Делитесь прогрессом и тренируйтесь вместе.',
      myCode: 'Мой код',
      copy: 'Скопировать',
      copied: 'Скопировано',
      friendCode: 'Код друга',
      accept: 'Принять',
      accepting: '...',
      inviteSuccess: '✅ Готово! Вы теперь друзья.',
      inviteError: 'Не удалось принять приглашение',
      inviteFailed: 'Не удалось принять приглашение',
      enterCode: 'Введите код',
      enterCodeText: 'Сначала введите код приглашения.',
      codeFromLink: 'Код из ссылки',
      noFriends: 'Пока нет друзей',
      noFriendsSubtitle: 'Поделитесь ссылкой, чтобы тренироваться вместе.',
      loadingError: 'Ошибка загрузки',
      planProgress: 'Прогресс плана',
      currentWeightLabel: 'Текущий вес',
      workoutsRemaining: 'Осталось тренировок',
      caloriesPerDay: 'ккал/день',
      caloriesByPlan: 'ккал по плану',
      weightModalTitle: 'Обновить вес',
      weightModalSubtitle: 'Текущий вес',
      weightModalSave: 'Сохранить',
      weightModalSaving: 'Сохранение...',
      weightModalCancel: 'Отмена',
      weightUpdated: 'Вес обновлен!',
      weightUpdateError: 'Ошибка',
      weightUpdateErrorText: 'Не удалось обновить вес',
      weightError: 'Введите корректный вес (1-300 кг)',
      weightUnit: 'кг',
      loadingProfile: 'Загрузка профиля...',
      shareMessage: 'Худеем вместе с BioSlim!💪',
      shareCodeLabel: 'Мой код приглашения',
      codeCopied: 'Код приглашения',
      codeCopiedText: 'Передайте другу этот код',
      supportBadge: 'Служба поддержки',
      supportTitle: 'Нужна помощь?',
      supportSubtitle: 'Опишите проблему, мы свяжемся с вами и поможем как можно скорее.',
      supportButton: 'Написать в поддержку',
      notifications: 'Уведомления',
      notificationsSubtitle: 'Получайте напоминания о приемах пищи и тренировках',
      notificationsEnabled: 'Включено',
      notificationsDisabled: 'Выключено',
      notificationsPermissionDenied: 'Уведомления отключены. Включите их в настройках системы.',
    },
    leaderboard: {
      title: 'Лидеры',
      subtitle: 'Топ пользователей по стрику',
      loading: 'Загрузка...',
      loadingError: 'Ошибка загрузки',
      retry: 'Повторить',
      empty: 'Лидерборд пуст',
      emptySubtitle: 'Будьте первым в топе!',
      you: 'Вы',
      days: 'дней',
      yourPosition: 'Ваша позиция',
      user: 'Пользователь',
      points: 'очк.',
    },
    support: {
      title: 'Служба поддержки',
      back: 'Назад',
      subtitle: 'Опишите проблему, и мы ответим как можно скорее.',
      subjectLabel: 'Тема обращения',
      subjectHint: 'Коротко опишите, что случилось',
      messageLabel: 'Сообщение',
      messageHint: 'Расскажите, что произошло и когда',
      emailLabel: 'Контактный email (необязательно)',
      button: 'Отправить сообщение',
      sending: 'Отправка...',
      success: 'Сообщение отправлено.',
      description: 'Мы свяжемся с вами в ближайшее время.',
      error: 'Не удалось отправить запрос. Попробуйте позже.',
      validation: {
        subjectRequired: 'Укажите тему обращения',
        subjectTooLong: 'Тема слишком длинная (макс. 128 символов)',
        messageRequired: 'Опишите проблему',
        messageTooLong: 'Сообщение слишком длинное (макс. 3000 символов)',
        emailInvalid: 'Введите корректный email',
      },
    },
    editProfile: {
      title: 'Редактировать профиль',
      subtitle: 'Обновите свои данные для более точных рекомендаций',
      mainInfo: 'Основная информация',
      name: 'Имя',
      namePlaceholder: 'Ваше имя',
      gender: 'Пол',
      physicalParams: 'Физические параметры',
      height: 'Рост (см)',
      heightPlaceholder: '180',
      currentWeight: 'Текущий вес (кг)',
      currentWeightPlaceholder: '75',
      targetWeight: 'Целевой вес (кг)',
      targetWeightPlaceholder: '70',
      goalsActivity: 'Цели и активность',
      goal: 'Цель',
      speed: 'Скорость',
      activityLevel: 'Уровень активности',
      nutrition: 'Питание',
      dietType: 'Тип питания',
      weightFluctuation: 'Колебания веса',
      save: 'Сохранить изменения',
      saving: '⏳ Сохранение...',
      success: 'Успешно! ✓',
      successText: 'Ваш профиль обновлен',
      error: 'Ошибка',
      errorText: 'Не удалось обновить профиль',
      saveError: 'Произошла ошибка при сохранении',
      nameEmpty: 'Имя не может быть пустым',
      noChanges: 'Уведомление',
      noChangesText: 'Вы не внесли никаких изменений',
      genderOptions: ['мужской', 'женский'],
      goalOptions: ['похудение', 'набор массы', 'поддержание веса'],
      speedOptions: ['быстро', 'средне', 'медленно'],
      activityOptions: ['низкий', 'средний', 'высокий'],
      dietOptions: ['всеядное', 'вегетарианское', 'веганское'],
      fluctuationOptions: ['±1 кг', '±2 кг', '±3 кг', '±5 кг'],
    },
    tabs: {
      notes: 'Заметки',
      nutrition: 'Питание',
      workouts: 'Тренировки',
      friends: 'Друзья',
      profile: 'Профиль',
      leaders: 'Лидеры',
    },
    hints: {
      skip: 'Пропустить',
      next: 'Далее',
      gotIt: 'Понятно',
      // Подсказки для экрана Notes
      notesCalendar: {
        title: 'Календарь',
        description: 'Выберите дату, чтобы посмотреть данные за конкретный день',
      },
      notesWater: {
        title: 'Вода',
        description: 'Отслеживайте количество выпитой воды. Нажмите на карточку, чтобы добавить или изменить значение',
      },
      notesSleepStress: {
        title: 'Сон и стресс',
        description: 'Записывайте качество сна и уровень стресса для лучшего понимания вашего самочувствия',
      },
      notesNutrition: {
        title: 'Питание',
        description: 'Здесь отображается сводка по питанию за выбранный день. Добавьте приёмы пищи в разделе "Питание"',
      },
      notesCharts: {
        title: 'Графики',
        description: 'Просматривайте графики калорий и других показателей для анализа прогресса',
      },
      // Подсказки для экрана Nutrition
      nutritionGauge: {
        title: 'Индикатор калорий',
        description: 'Здесь показано, сколько калорий вы употребили из дневной нормы',
      },
      nutritionMeals: {
        title: 'Приёмы пищи',
        description: 'Добавляйте блюда к каждому приёму пищи. Нажмите на приём пищи, чтобы добавить блюдо',
      },
      nutritionDatePicker: {
        title: 'Выбор даты',
        description: 'Выберите дату, чтобы посмотреть питание за другой день',
      },
      // Подсказки для экрана Profile
      profileSettings: {
        title: 'Настройки',
        description: 'Здесь вы можете изменить свои данные, язык и другие настройки',
      },
      profileFriends: {
        title: 'Друзья',
        description: 'Приглашайте друзей и следите за их прогрессом',
      },
      profileStats: {
        title: 'Статистика',
        description: 'Просматривайте свою статистику и достижения',
      },
      // Подсказки для экрана Leaderboard
      leaderboardRank: {
        title: 'Ваш рейтинг',
        description: 'Здесь показана ваша позиция в рейтинге по стрику',
      },
      leaderboardList: {
        title: 'Рейтинг',
        description: 'Список пользователей с самым длинным стриком. Поддерживайте ежедневную активность!',
      },
      // Подсказки для навигации
      navigationScan: {
        title: 'Сканер еды',
        description: 'Нажмите на эту кнопку, чтобы отсканировать еду и добавить её в дневник питания',
      },
      navigationTabs: {
        title: 'Навигация',
        description: 'Используйте нижнюю панель для перехода между разделами приложения',
      },
    },
    workouts: {
      main: {
        title: 'Ваша программа тренировок',
        subtitle: '{frequency} тренировок в неделю • {goal}',
        noProgram: 'Программа не найдена',
        noProgramDesc: 'Создайте персональную программу тренировок',
        createProgram: 'Создать программу',
        loading: 'Загрузка тренировок...',
        error: 'Ошибка загрузки',
        errorDesc: 'Не удалось загрузить программу тренировок',
        today: 'Сегодня',
        week: 'Неделя',
        exercises: 'упражнений',
        minutes: 'мин',
        completed: 'Выполнено',
        notCompleted: 'Не выполнено',
        statsTitle: 'Статистика',
        frequencyLabel: 'Тренировок в неделю',
        frequencySubtext: 'по текущему плану',
        goalLabel: 'Цель',
        goalSubtext: 'фокус программы',
        goalFallback: 'Цель не указана',
      },
      detail: {
        intensity: 'Интенсивность',
        duration: 'Длительность',
        calories: 'Калории',
        exercises: 'Упражнения',
        equipmentTip: '💡 Совет',
        equipmentTipText: 'Если у вас нет необходимого инвентаря, замените его подручными средствами: сумка с бутылкой вместо гантелей, стул для отжиманий и т.д.',
        low: 'низкая',
        medium: 'средняя',
        high: 'высокая',
      },
      exercise: {
        sets: 'Подходы',
        addSet: 'Добавить подход',
        weight: 'Вес',
        reps: 'Повторения',
        rest: 'Отдых',
        howToPerform: 'Как выполнять',
        save: 'Сохранить',
        saving: 'Сохранение...',
        maxWeight: 'Максимальный вес',
        lastWorkout: 'Прошлая тренировка',
        kg: 'кг',
        noData: 'Нет данных',
        remove: 'Удалить',
        edit: 'Редактировать',
        equipmentVideoTip: 'Если вы не владеете инвентарем, который указан на видео, вы можете заменить его на бутылку с водой или сумку с утяжелением',
      },
      complete: {
        swipeToComplete: 'Завершить тренировку',
        swipeHint: 'Нажмите, чтобы отметить тренировку выполненной',
        completing: 'Завершение...',
        congratulations: 'Поздравляем!',
        completed: 'Тренировка выполнена!',
        error: 'Ошибка',
        errorDesc: 'Не удалось завершить тренировку',
      },
    },
    workoutSurvey: {
      common: {
        continue: 'Продолжить',
      },
      health: {
        title: 'Подключение к\nApple Health',
        subtitle: 'Синхронизация данных о тренировках и активности',
        alertTitle: 'Доступ к Apple Health',
        alertText: 'Для подключения Apple Health необходимо разрешить доступ в настройках приложения. Открыть настройки?',
        alertCancel: 'Отмена',
        alertOpen: 'Открыть',
        errorTitle: 'Ошибка',
        errorText: 'Не удалось запросить доступ к Apple Health. Вы можете подключить его позже в настройках.',
        allow: 'Разрешить',
        skip: 'Пропустить',
      },
      location: {
        title: 'Где вы тренируетесь?',
        subtitle: 'Выберите место для тренировок',
        options: {
          home: { title: 'Дома', subtitle: 'Тренировки в домашних условиях' },
          gym: { title: 'В тренажерном зале', subtitle: 'Полный доступ к оборудованию' },
          outdoor: { title: 'На улице', subtitle: 'Тренировки на свежем воздухе' },
        },
      },
      level: {
        title: 'Какой у вас уровень физической подготовки?',
        subtitle: 'Перетащите для настройки',
        levels: {
          1: { label: 'Новичок', desc: 'Только начинаю' },
          2: { label: 'Начальный', desc: 'Иногда тренируюсь' },
          3: { label: 'Средний', desc: 'Регулярно тренируюсь' },
          4: { label: 'Продвинутый', desc: 'Тренируюсь часто' },
          5: { label: 'Атлет', desc: 'Профессиональный уровень' },
        },
      },
      muscles: {
        title: 'Какие группы мышц хотите прокачать?',
        groups: {
          chest: { title: 'Грудь' },
          back: { title: 'Спина', subtitle: 'Широчайшие, ромбовидные' },
          shoulders: { title: 'Плечи', subtitle: 'Дельты, трапеции' },
          legs: { title: 'Ноги', subtitle: 'Квадрицепс, бицепс бедра' },
          arms: { title: 'Руки', subtitle: 'Бицепс, трицепс' },
          abs: { title: 'Пресс', subtitle: 'Прямая, косые мышцы' },
          glutes: { title: 'Ягодицы', subtitle: 'Большая, средняя ягодичная' },
        },
      },
      equipment: {
        title: 'Какой инвентарь у вас есть?',
        items: {
          dumbbells: 'Гантели',
          barbell: 'Штанга',
          kettlebells: 'Гири',
          resistance_bands: 'Резинки спортивные',
          pull_up_bar: 'Турник',
          chair: 'Стул',
          sofa: 'Диван',
          bag: 'Сумка',
          towel: 'Полотенце',
          yoga_mat: 'Коврик для йоги',
          jump_rope: 'Скакалка',
          roller: 'Ролик',
          wheel_roller: 'Колесо для пресса',
          bottle: 'Бутылка',
          none: 'Без инвентаря',
        },
      },
      frequency: {
        title: 'Сколько раз в неделю вы хотите тренироваться?',
        subtitle: 'Выберите количество тренировок для вашей программы',
        options: {
          1: '1 раз в неделю',
          2: '2 раза в неделю',
          3: '3 раза в неделю',
          4: '4 раза в неделю',
          5: '5 раз в неделю',
          6: '6 раз в неделю',
          7: '7 раз в неделю',
        },
        generating: 'Генерируем тренировку...',
        generateAction: 'Сгенерировать программу',
        progressStart: 'Начинаем генерацию...',
        progressAnalyze: 'Анализируем ваши данные...',
        progressForm: 'Формируем программу...',
        progressDone: 'Готово!',
        authRequired: 'Необходима авторизация для генерации программы тренировок',
        errorTitle: 'Ошибка',
        errorGenerate: 'Произошла ошибка при генерации тренировки',
      },
      complete: {
        progressStart: 'Начинаем генерацию...',
        progressAnalyze: 'Анализируем ваши данные...',
        progressSelect: 'Подбираем упражнения...',
        progressForm: 'Формируем программу...',
        progressOptimize: 'Оптимизируем нагрузку...',
        progressAlmost: 'Почти готово...',
        progressDone: 'Готово!',
        errorGenerate: 'Не удалось сгенерировать тренировку',
      },
    },
    foodScanner: {
      title: 'Сканировать еду',
      subtitle: 'Наведите камеру на блюдо',
      takePhoto: 'Сфотографировать',
      chooseFromGallery: 'Выбрать из галереи',
      permissionRequired: 'Необходимо разрешение',
      permissionDesc: 'Разрешите доступ к камере для продолжения',
      analyzing: 'Сканирование...',
      error: 'Ошибка',
      errorDesc: 'Не удалось проанализировать изображение. Попробуйте другое фото.',
      loadingCamera: 'Загрузка камеры...',
      cameraAccess: 'Доступ к камере',
      cameraAccessDesc: 'Разрешите доступ к камере для сканирования еды',
      allowAccess: 'Разрешить доступ',
    },
    foodAnalysis: {
      title: 'Анализ еды',
      portion: 'Порция',
      per100g: '100г',
      calories: 'Калории',
      protein: 'Белки',
      fat: 'Жиры',
      carbs: 'Углеводы',
      save: 'Сохранить',
      saving: 'Сохраняем...',
      saved: 'Сохранено',
      edit: 'Изменить',
      cancel: 'Отмена',
      selectMealType: 'Выберите приём пищи',
      name: 'Название продукта',
      portionSize: 'Порция (г)',
      error: 'Ошибка',
      errorDesc: 'Не удалось сохранить данные',
      success: 'Успешно',
      successDesc: 'Данные сохранены',
      dataError: 'Ошибка данных',
      back: 'Назад',
      analysisErrorDesc: 'Не удалось проанализировать описание. Попробуйте уточнить детали.',
      analysisError: 'Произошла ошибка при анализе',
      dish: 'Блюдо',
      saveError: 'Не удалось сохранить блюдо. Попробуйте снова.',
      fiber: 'Клетчатка',
      sugar: 'Сахар',
      sodium: 'Натрий',
      cholesterol: 'Холестерин',
      existingBannerTitle: 'Это блюдо уже в дневнике',
      existingBannerSubtitle: 'Вы можете обновить сохранённые данные, если что-то изменилось.',
      resultsTitle: 'Результаты анализа',
      checking: 'Проверяем...',
      updateEntry: 'Обновить запись',
      addToDiary: 'Добавить в дневник',
      addedToPastDate: 'Еда успешно добавлена в дневник за {date}',
      proteinShort: 'Б',
      fatShort: 'Ж',
      carbsShort: 'У',
    },
    addMeal: {
      title: 'Добавить блюдо',
      subtitle: 'Сфотографируйте еду или выберите фото из галереи',
      takePhoto: 'Сделать фото',
      takePhotoDesc: 'Откройте камеру и сфотографируйте блюдо',
      chooseFromGallery: 'Выбрать из галереи',
      chooseFromGalleryDesc: 'Загрузите готовое фото из галереи',
      permissionRequired: 'Необходимо разрешение',
      permissionDesc: 'Разрешите доступ к камере для продолжения',
      analyzing: 'Анализируем блюдо...',
      analyzingSubtitle: 'ИИ определяет калории и нутриенты',
      error: 'Ошибка',
      errorDesc: 'Не удалось проанализировать изображение',
      manualEntry: 'Добавить вручную',
      manualEntryDesc: 'Введите данные самостоятельно',
      tipsTitle: '💡 Советы для лучшего результата:',
      tip1: 'Фотографируйте блюдо при хорошем освещении',
      tip2: 'Покажите всё блюдо целиком',
      tip3: 'Избегайте размытых фотографий',
      tip4: 'Старайтесь не закрывать еду руками',
    },
    addManualMeal: {
      title: 'Опишите блюдо',
      analyzing: 'Анализируем...',
      analyzingSubtitle: 'ИИ определяет калории и нутриенты',
      subtitle: 'Нажмите на кнопку и опишите блюдо голосом',
      subtitleManual: 'Введите описание блюда',
      inputLabel: 'Что вы съели?',
      placeholder: 'Например: яичница из 3-х яиц',
      examplesTitle: 'Или выберите пример:',
      tipsTitle: '💡 Для лучшего результата:',
      tip1: 'Укажите вес или количество (например, "200г", "2 шт")',
      tip2: 'Опишите способ приготовления (жареное, вареное)',
      tip3: 'Добавьте основные ингредиенты',
      analyze: 'Проанализировать',
      errorDescription: 'Введите описание блюда',
      errorLogin: 'Необходимо войти в систему',
      errorAnalyze: 'Не удалось проанализировать описание. Попробуйте уточнить детали.',
      tapToRecord: 'Нажмите для записи',
      tapToRecordAgain: 'Нажмите для новой записи',
      showManualInput: '✏️ Ввести вручную',
      hideManualInput: 'Скрыть ручной ввод',
      voiceMode: 'Диктовка',
      voiceModeDesc: 'Опишите блюдо голосом',
      manualMode: 'Ручной ввод',
      manualModeDesc: 'Введите описание вручную',
      backToSelection: '← Выбрать другой способ',
      examples: [
        '🍳 Яичница из 3-х яиц',
        '🥗 Греческий салат',
        '🍗 Куриная грудка 200г',
        '🍚 Рис с овощами',
        '🥤 Протеиновый коктейль',
      ],
    },
    voiceDictation: {
      permissionRequired: 'Требуется разрешение',
      permissionMessage: 'Для диктовки необходимо разрешение на использование микрофона',
      permissionError: 'Не удалось получить разрешение на микрофон',
      error: 'Ошибка',
      recordError: 'Не удалось начать запись',
      stopError: 'Не удалось остановить запись',
      transcribeError: 'Не удалось распознать речь',
      playError: 'Не удалось воспроизвести запись',
      loginRequired: 'Необходимо войти в систему',
      transcribing: 'Распознавание речи...',
      recording: 'Идет запись...',
      placeholder: 'Нажмите на оранжевый круг, чтобы начать запись',
      cancel: 'Отменить',
      save: 'Сохранить',
    },
    selectMealType: {
      title: 'Выберите приём пищи',
      subtitle: 'Для какого приёма пищи вы хотите добавить блюдо?',
      breakfast: 'Завтрак',
      breakfastDesc: 'Утренний приём пищи',
      lunch: 'Обед',
      lunchDesc: 'Дневной приём пищи',
      snack: 'Перекус',
      snackDesc: 'Лёгкий перекус',
      dinner: 'Ужин',
      dinnerDesc: 'Вечерний приём пищи',
    },
    notes: {
      title: 'Заметки',
      subtitle: 'Отслеживайте свой прогресс',
      nutritionSummary: 'Итоги по питанию',
      calories: 'Калории',
      proteins: 'Белки',
      fats: 'Жиры',
      carbs: 'Углеводы',
      totalPerDay: 'Всего за день',
      addMeal: 'Добавьте приёмы пищи, чтобы увидеть дневную сводку.',
      whatYouAte: 'Что вы ели',
      openInNutrition: 'Открыть в разделе питания ›',
      addMealEmpty: 'Добавьте блюдо, чтобы увидеть детали питания за этот день.',
      meals: {
        breakfast: 'Завтрак',
        lunch: 'Обед',
        snack: 'Перекус',
        dinner: 'Ужин',
      },
      moreDishes: 'и ещё {count} {plural}',
      dish: 'блюдо',
      dishes: 'блюда',
      gramsUnit: 'г',
      mgUnit: 'мг',
      water: 'Вода',
      waterMarked: 'Отмечено сегодня',
      waterClick: 'Нажмите, чтобы изменить',
      sleep: 'Сон',
      stress: 'Стресс',
      sleepStress: 'Сон и стресс',
      sleepStressMarked: 'Отмечено сегодня',
      daysRemaining: 'Осталось {days} {plural}',
      day: 'день',
      days: 'дней',
      dayPlural: 'дня',
      sleepStressClick: 'Нажмите, чтобы изменить',
      sleepStressClickToRate: 'Нажмите, чтобы оценить',
      tipTitle: '💡 Совет дня',
      tipDefault: 'Заполните данные о сне и стрессе, чтобы получать персональные рекомендации.',
      tipSleep: '💤 Основываясь на вашем уровне сна, рекомендуем увеличить потребление белка на 15–20 г для лучшего восстановления.',
      tipStress: '🧘 Высокий уровень стресса. Рекомендуем медитацию, больше овощей и клетчатки, приём магния.',
      tipLowSleepStress: '⚠️ Мало сна и высокий стресс. Уменьшите интенсивность тренировок и увеличьте время отдыха.',
      tipGreat: '🎉 Отличные показатели! Можно повысить интенсивность тренировок для более быстрого прогресса.',
      tipGood: '✨ Хорошие показатели! Продолжайте поддерживать здоровый режим сна и стресса.',
      loading: 'Загрузка...',
      wellnessLabels: {
        sleep: {
          perfect: 'Идеальный',
          excellent: 'Отличный',
          good: 'Хороший',
          average: 'Средний',
          bad: 'Плохой',
          terrible: 'Ужасный',
        },
        stress: {
          panic: 'Паника',
          stress: 'Стресс',
          tense: 'Напряжённый',
          normal: 'Нормальный',
          relaxed: 'Расслабленный',
          calm: 'Спокойный',
        },
      },
      wellnessFormat: '{sleep}ч сна • {stress} стресс',
      health: {
        title: 'Apple Health',
        titleAndroid: 'Health Connect',
        sync: 'Синхронизация данных...',
        updated: 'Обновлено {time}',
        connect: 'Подключите {platform}, чтобы видеть активность',
        connectToSee: 'Подключите {platform}, чтобы видеть данные о тренировках',
        connectButton: 'Подключить',
        refresh: '↻',
        stats: {
          steps: 'Шаги',
          distance: 'Дистанция',
          energy: 'Энергия',
          mindful: 'Медитация',
          heartRate: 'Средний пульс',
        },
        units: {
          steps: 'шагов',
          km: 'км',
          kcal: 'ккал',
          min: 'мин',
          bpm: 'уд/мин',
        },
        timeAgo: {
          justNow: 'только что',
          minutesAgo: '{count} мин назад',
          hoursAgo: '{count} ч назад',
          longAgo: 'давно',
        },
        errors: {
          platformNotAvailable: '{platform} недоступен на этой платформе',
          failedToGetData: 'Не удалось получить данные из {platform}',
        },
      },
      calendar: {
        days: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
        daysFromSunday: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
      },
      daysShort: 'дн',
      waterModal: {
        title: '💧 Вода',
        instruction: 'Проведите вверх/вниз по резервуару, чтобы изменить уровень',
        current: 'ТЕКУЩЕЕ',
        goal: 'ЦЕЛЬ',
        save: 'Сохранить',
      },
      sleepStressModal: {
        title: 'Сон и стресс',
        sleepTitle: 'Сколько часов вы спали?',
        stressTitle: 'Уровень стресса?',
        save: 'Сохранить',
        hours: 'часов',
        outOf10: 'из 10',
        options: {
          sleep: {
            terrible: 'Ужасно',
            bad: 'Плохо',
            average: 'Средне',
            good: 'Хорошо',
            excellent: 'Отлично',
            perfect: 'Идеально',
          },
          stress: {
            calm: 'Спокойный',
            relaxed: 'Расслабленный',
            normal: 'Нормальный',
            tense: 'Напряжённый',
            stress: 'Стресс',
            panic: 'Паника',
          },
        },
      },
      caloriesChart: {
        average: 'В среднем',
        kcal: 'Ккал',
        months: [
          'Январь',
          'Февраль',
          'Март',
          'Апрель',
          'Май',
          'Июнь',
          'Июль',
          'Август',
          'Сентябрь',
          'Октябрь',
          'Ноябрь',
          'Декабрь',
        ],
      },
      wellnessStats: 'Состояние',
      noWellnessData: 'Нет данных за выбранный период',
      trackWaterSleepStress: 'Отслеживайте воду, сон и стресс каждый день',
      streak: {
        title: 'Стрикт',
        start: 'Начните стрикт',
        day: 'день',
        dayPlural: 'дня',
        daysPlural: 'дней',
        info: {
          title: 'Как работает стрикт?',
          rulesTitle: 'Правила:',
          button: 'Понятно',
          note: 'Стрикт обновляется автоматически каждые 10 минут. Проверяется выполнение плана за вчерашний день.',
          muscleGain: {
            description: 'Для набора массы стрикт считается выполненным, если вы выполнили план по калориям, не ниже чем на 250 ккал от вашей дневной нормы.',
            rule1: 'Выполняйте план по калориям',
            rule2: 'Не ниже чем на 250 ккал от нормы',
            rule3: '1 день = 1 балл',
          },
          weightLoss: {
            description: 'Для похудения стрикт считается выполненным, если вы не перевыполнили план более чем на 250 ккал от вашей дневной нормы. При этом важно, чтобы вы отсканировали еду минимум 3 раза за день.',
            rule1: 'Не перевыполняйте план более чем на 250 ккал',
            rule2: 'Отсканируйте еду минимум 3 раза за день',
            rule3: '1 день = 1 балл',
          },
          default: {
            description: 'Стрикт отслеживает ежедневное выполнение вашего плана по калориям.',
            rule1: 'Выполняйте план по калориям',
            rule2: '1 день = 1 балл',
          },
        },
      },
    },
    missedPlan: {
      title: 'План не выполнен',
      subtitle: 'Вы не выполнили план за следующий день:',
      message: 'Не расстраивайтесь! Продолжайте двигаться к своей цели. Каждый день - это новая возможность.',
      button: 'Понятно',
    },
    recipes: {
      title: 'Рецепты из ваших продуктов',
      subtitle: 'Сфотографируйте продукты или загрузите фото — мы предложим рецепты под вашу цель и питание.',
      photo: 'Фото',
      gallery: 'Галерея',
      manual: 'Вручную',
      manualPlaceholder: 'Например: куриная грудка, помидоры, лук, оливковое масло, чеснок',
      forYourGoals: 'Под вашу цель',
      goal: 'Цель',
      dietType: 'Тип питания',
      mealType: 'Приём пищи',
      comment: 'Комментарий (опционально)',
      commentPlaceholder: 'Например: хочу что‑то лёгкое, без молочки',
      additionalIngredients: 'Дополнительные ингредиенты',
      findRecipes: 'Найти рецепты',
      loading: 'Ищем рецепты...',
      loadingSubtext: 'Анализируем ваши продукты',
      goals: {
        fatLoss: 'Похудение',
        muscleGain: 'Набор массы',
        maintenance: 'Поддержание',
      },
      diets: {
        omnivore: 'Всеядное',
        vegetarian: 'Вегетарианское',
        vegan: 'Веганское',
        keto: 'Кето',
        pescatarian: 'Пескатарианское',
      },
      ingredients: {
        meat: 'мясо',
        potato: 'картофель',
        onion: 'лук',
        flour: 'мука',
        carrot: 'морковь',
      },
      errors: {
        permission: 'Нужно разрешение',
        permissionDesc: 'Разрешите доступ к камере/галерее',
        imageError: 'Ошибка',
        imageErrorDesc: 'Не удалось загрузить изображение',
        loginRequired: 'Ошибка',
        loginRequiredDesc: 'Нужно войти в аккаунт',
        addData: 'Добавьте данные',
        addDataDesc: 'Добавьте фото продуктов или опишите их текстом',
        findError: 'Ошибка',
        findErrorDesc: 'Не удалось найти рецепты. Попробуйте другое фото.',
        findErrorRetry: 'Ошибка',
        findErrorRetryDesc: 'Не удалось найти рецепты. Попробуйте ещё раз.',
      },
    },
    recipesList: {
      title: 'Подходящие рецепты',
      found: 'Найдено {count} {plural}',
      recipe: 'рецепт',
      recipes2: 'рецепта',
      recipes5: 'рецептов',
      detectedIngredients: 'Обнаруженные ингредиенты',
      notFound: 'Рецепты не найдены',
      notFoundDesc: 'Не удалось найти рецепты по вашим продуктам. Попробуйте другое фото или измените параметры.',
      back: 'Вернуться',
      nutrition: 'Пищевая ценность',
      ingredients: 'Ингредиенты',
      instructions: 'Инструкции',
      loading: 'Ищем рецепты...',
      loadingSubtext: 'Анализируем ваши продукты',
    },
    bodyTransform: {
      title: 'Трансформация тела',
      mainTitle: 'Кем вы хотите стать?',
      subtitle: 'Загрузите фото и выберите желаемый вес',
      currentWeightLabel: 'Ваш текущий вес',
      goalPrompt: 'Вы хотите набрать массу или похудеть?',
      gainMuscle: 'Набрать массу',
      loseWeight: 'Похудеть',
      errorNoGoal: 'Выберите цель: набрать массу или похудеть',
      generating: 'Генерация трансформации...',
      changePhoto: 'Изменить фото',
      uploadFromGallery: 'Загрузить из галереи',
      takePhoto: 'Сделать фото',
      processingImage: 'Обработка изображения...',
      desiredWeight: 'Желаемый вес',
      range: 'Диапазон',
      rangeHint: 'Диапазон: {min} - {max} кг',
      createTransform: 'Создать трансформацию',
      error: 'Ошибка',
      errorBase64: 'Не удалось получить Base64 изображение после обработки.',
      errorProcessing: 'Не удалось обработать изображение.',
      permissionRequired: 'Требуется разрешение',
      permissionGallery: 'Разрешите доступ к галерее',
      permissionCamera: 'Разрешите доступ к камере',
      errorNoPhoto: 'Выберите фото',
      errorSameWeight: 'Выберите другой вес для трансформации',
      errorNoAuth: 'Вам нужно войти в систему',
      photoNotSuitable: 'Фото не подходит',
      photoNotSuitableText: 'Не удалось построить трансформацию из этого фото.\n\nПопробуйте сделать новое фото: полное тело, хорошее освещение, лицом к камере, без сильных теней и бликов.',
      photoNotSuitableError: 'Не удалось получить ответ от сервера для этого фото.\n\nСкорее всего кадр не сработал. Попробуйте сделать новое фото: полное тело, хорошее освещение, без сильных теней и размытия.',
      weightUnit: 'кг',
      apiStyle: 'реалистичная фотография, мягкий свет',
    },
    bodyTransformResult: {
      title: 'Результат',
      mainTitle: 'Ваша трансформация',
      subtitleLose: 'Так вы будете выглядеть после похудения',
      subtitleGain: 'Так вы будете выглядеть после набора веса',
      current: 'Текущий',
      target: 'Целевой',
      change: 'Изменение',
      comparison: 'Сравнение',
      result: 'Результат',
      before: 'До',
      after: 'После',
      info: 'Это визуализация на основе ИИ. Фактические результаты зависят от многих факторов.',
      startJourney: 'Начать путь',
      tryAnotherWeight: 'Попробовать другой вес',
      shareMessage: 'Моя трансформация: {current}кг → {target}кг ({delta})',
      shareMessageSimple: 'Моя трансформация в BioSlim. Попробуйте и вы!',
      weightUnit: 'кг',
    },
    privacy: {
      consentTitle: 'Конфиденциальность\nпревыше всего',
      consentText: 'Я соглашаюсь с обработкой персональных данных и принимаю ',
      privacyPolicy: 'Политику конфиденциальности',
      and: ' и ',
      termsOfUse: 'Пользовательское соглашение',
      dot: '.',
      nextButton: 'Далее',
      saving: 'Сохраняем...',
      error: 'Ошибка',
      errorMessage: 'Не удалось сохранить согласие. Попробуйте ещё раз.',
      backButton: 'Назад',
      privacyPolicyTitle: 'Политика конфиденциальности',
      termsTitle: 'Пользовательское соглашение',
      privacyPolicyText: `# Политика конфиденциальности

1. Общие положения
Настоящая Политика конфиденциальности описывает, какие данные мы собираем, как используем, храним и защищаем персональные данные пользователей фитнес‑приложения (далее — «Приложение»).

Используя Приложение, пользователь подтверждает, что ознакомился и согласен с настоящей Политикой конфиденциальности.

2. Какие данные мы собираем
Мы можем собирать следующие категории данных:

2.1 Персональные данные
- имя или никнейм
- фотография профиля (если добавляется пользователем)

2.2 Данные о здоровье и образе жизни
- рост, вес
- цели (похудение, набор массы и т.д.)
- данные о питании (калории, БЖУ)
- данные о потреблении воды
- прогресс тренировок

2.3 Контент, предоставляемый пользователем
- фотографии еды (для анализа калорий)
- текстовые описания еды (для расчёта БЖУ)
- ответы на опросы

2.4 Социальные данные
- список друзей
- данные о прогрессе, которыми пользователь делится с друзьями

2.5 Технические данные
- тип устройства и ОС
- язык приложения
- обезличенные данные об использовании приложения (аналитика)

3. Как мы используем данные
Данные используются для:
- расчёта калорий и БЖУ
- формирования персональных тренировок
- отображения прогресса питания, воды и активности
- работы социальных функций (друзья, совместный прогресс)
- улучшения качества приложения

4. Передача данных третьим лицам
Мы не продаём персональные данные пользователей.

Данные могут передаваться:
- сервисам аналитики (в обезличенном виде)
- облачным сервисам хранения данных

Передача данных осуществляется только в объёме, необходимом для работы Приложения.

5. Фото еды и анализ
Фотографии еды используются исключительно для:
- анализа и расчёта калорийности и БЖУ

Мы не используем фотографии в рекламных целях и не публикуем их без согласия пользователя.

6. Социальные функции
Пользователь сам определяет:
- кого добавить в друзья
- какой прогресс будет доступен друзьям

Информация о прогрессе видна только тем пользователям, которым вы предоставили доступ.

7. Хранение и защита данных
Мы применяем разумные технические и организационные меры для защиты данных от утраты, несанкционированного доступа и раскрытия.

8. Права пользователя
Пользователь имеет право:
- просматривать и изменять свои данные
- удалять аккаунт
- отозвать согласие на обработку данных

9. Изменения политики
Мы можем обновлять настоящую Политику. Актуальная версия всегда доступна в Приложении.`,
      termsText: `# Пользовательское соглашение (Terms of Use)

1. Общие условия
Настоящее Пользовательское соглашение регулирует использование фитнес‑приложения.

Используя Приложение, пользователь соглашается с условиями данного Соглашения.

2. Назначение приложения
Приложение предоставляет:
- расчёт калорий и БЖУ
- рекомендации по тренировкам
- отслеживание питания, воды и прогресса
- социальные функции

Приложение не является медицинским сервисом.

3. Отказ от медицинской ответственности
Информация и рекомендации в Приложении:
- носят ознакомительный характер
- не являются медицинской консультацией

Пользователь использует Приложение на свой риск.

Перед началом тренировок рекомендуется проконсультироваться со специалистом.

4. Ответственность пользователя
Пользователь обязуется:
- предоставлять достоверные данные
- использовать Приложение законно
- не нарушать права других пользователей

5. Социальные функции
Пользователь несёт ответственность за:
- контент, который он публикует
- общение с другими пользователями

Запрещены:
- оскорбления
- спам
- злоупотребление функциями

6. Блокировка аккаунта
Мы оставляем за собой право:
- ограничить или заблокировать аккаунт
- удалить контент
в случае нарушения условий Соглашения.

7. Интеллектуальная собственность
Все материалы Приложения (дизайн, тексты, тренировки, алгоритмы) являются нашей интеллектуальной собственностью.

Копирование и распространение запрещены без разрешения.

8. Ограничение ответственности
Мы не несем ответственности за:
- ошибки в расчётах калорий и БЖУ
- травмы или вред здоровью
- убытки, возникшие при использовании Приложения

9. Изменения условий
Мы можем изменять настоящее Соглашение. Продолжение использования означает согласие с обновлёнными условиями.`,
    },
  },
  en: {
    welcome: {
      title: 'BioSlim',
      subtitle: 'Your personal assistant\nin achieving goals',
      feature1: 'Calorie tracking',
      feature2: 'Workout plan',
      feature3: 'Goal achievement',
      startButton: 'Start',
      loginText: 'Already have an account? ',
      loginLink: 'Log in',
    },
    name: {
      title: 'What is your name?',
      subtitle: 'We want to know you better',
      placeholder: 'Enter your name',
      nextButton: 'Next',
    },
    age: {
      title: 'How old are you?',
      subtitle: 'This will help us create a personalized program',
      unit: 'years old',
      continue: 'Continue',
    },
    niceToMeetYou: {
      greeting: 'Nice to meet you,',
    },
    genderTheme: {
      great: 'Great!',
      willSetup: 'We will customize your theme to ',
      male: 'male',
      female: 'female',
    },
    language: {
      select: 'Select language',
      russian: 'Русский',
      english: 'English',
      kazakh: 'Қазақша',
    },
    returningUser: {
      title: 'Have you used BioSlim before?',
      subtitle: 'If you already have an account — sign in. If this is your first time — let\'s continue with registration.',
      yesButton: 'Yes, I already have an account',
      noButton: 'No, this is my first time',
    },
    auth: {
      accountExistsTitle: 'Account already exists',
      accountExistsMessage: 'You already have an account with this email. You can use your existing account or replace it with data from the new sign-in.',
      useExistingAccount: 'Use existing account',
      replaceWithNewData: 'Replace with new data',
      googleAccountLinked: 'This Google account is already linked to a profile. Sign in to it?',
      login: 'Sign In',
      cancel: 'Cancel',
      errorLogin: 'Login error',
      errorReplace: 'Account data replacement error',
    },
    gender: {
      title: 'Select your gender',
      subtitle: 'This will help us create a personalized program',
      male: 'Male',
      maleLabel: 'Guy',
      maleSubtitle: 'Program for men',
      female: 'Female',
      femaleLabel: 'Girl',
      femaleSubtitle: 'Program for women',
      info: '💡 You can change this data later in settings',
    },
    caloriesMode: {
      description: 'Creating your personal body transformation program',
    },
    goalTime: {
      title: 'To achieve your goal it will take',
      days: 'days',
      description: 'By following the app recommendations you will achieve your desired result',
    },
    saveData: {
      message: 'Now let\'s save your data',
      processing: 'Please wait...',
    },
    subscription: {
      title: 'Unlock All Features',
      subtitle: 'Get full access to all app features',
      monthly: 'Monthly',
      yearly: 'Yearly',
      perMonth: 'per month',
      perYear: 'per year',
      recommended: 'Recommended',
      save: 'Save',
      subscribe: 'Subscribe',
      skip: 'Skip',
      continue: 'Continue',
      loading: 'Loading...',
      error: 'Error',
      success: 'Success',
      successMessage: 'Subscription activated! You now have access to all features.',
      initError: 'Failed to initialize subscription system. You can continue without subscription.',
      purchaseError: 'Failed to complete purchase. Please try again.',
      processingError: 'Error processing purchase. Please contact support.',
      productNotFound: 'Product not found. Please try again later.',
      terms: 'Subscription will automatically renew unless cancelled 24 hours before the end of the period. Payment will be charged to your iTunes/Google Play account.',
      feature1: 'Unlimited calorie and macronutrient tracking',
      feature2: 'Personalized workout and nutrition plans',
      feature3: 'Advanced analytics and statistics',
      feature4: 'Priority support and updates',
    },
    nutrition: {
      caloriesLabel: 'You need to consume',
      caloriesUnit: 'kcal',
      caloriesDescription: 'per day to achieve your goal',
      macrosLabel: 'Your macronutrients',
      proteins: 'Proteins',
      proteinsUnit: 'g',
      carbs: 'Carbs',
      carbsUnit: 'g',
      fats: 'Fats',
      fatsUnit: 'g',
      macrosDescription: 'per day for optimal results',
      waterLabel: 'You need to drink',
      waterUnit: 'ml',
      waterDescription: 'of water per day to maintain health',
      continue: 'Continue',
      summary: 'Daily summary',
      startDay: 'Start your day',
      addFirstMeal: 'add your first meal',
      remaining: 'Remaining',
      meals: 'Meals',
      noRecords: 'No records. Add a dish for this meal.',
      portion: 'Portion',
      recipesFromProducts: 'Recipes from your products',
      recipesSubtitle: 'Take a photo of products, and we will suggest meal ideas for your goal',
      recipesFromProductsTitle: 'Recipes from your products',
      recipesFromProductsSubtitle: 'Take a photo of products or upload a photo — we will suggest recipes that perfectly match your goal and nutrition.',
    },
    workoutActivity: {
      title: 'Activity level',
      subtitle: 'How many times a week do you exercise?',
      none: "Don't exercise",
      noneDesc: 'Starting from scratch',
      low: '1-2 times a week',
      lowDesc: 'Light activity',
      medium: '3-4 times a week',
      mediumDesc: 'Moderate activity',
      high: '5+ times a week',
      highDesc: 'High activity',
      info: '💡 This affects the calculation of your daily calorie intake',
    },
    source: {
      title: 'Where did you hear about us?',
      subtitle: 'This will help us become better for you',
      instagram: 'Instagram',
      instagramDesc: 'Social network',
      tiktok: 'TikTok',
      tiktokDesc: 'Short videos',
      youtube: 'YouTube',
      youtubeDesc: 'Video platform',
      friend: 'From friends',
      friendDesc: 'Recommendation',
      search: 'Google search',
      searchDesc: 'Search engine',
      other: 'Other',
      otherDesc: 'Other source',
      info: '🙏 Thank you for your feedback! We value every user',
    },
    heightWeight: {
      title: 'Your parameters',
      subtitle: 'Enter your current height and weight for accurate calculation',
      height: 'Height',
      weight: 'Weight',
      heightPlaceholder: '5\'10"',
      weightPlaceholder: '150',
      heightUnit: 'ft in',
      weightUnit: 'lbs',
      cmUnit: 'cm',
      kgUnit: 'kg',
      bmiLabel: 'Your Body Mass Index (BMI)',
      bmiSubtitle: 'This will help us better understand your condition',
      bmiInfo: 'Body Mass Index helps assess the correspondence between weight and height',
      underweight: 'Underweight',
      normal: 'Normal weight',
      overweight: 'Overweight',
      obesity: 'Obesity',
      info: 'This data is needed to calculate your base calorie intake and personalized recommendations',
      continue: 'Continue',
    },
    goal: {
      title: 'Your main goal',
      subtitle: 'Choose a direction for a personalized program',
      lose: 'Lose weight',
      loseDesc: 'Reduce body fat percentage',
      loseBenefit1: 'Calorie deficit',
      loseBenefit2: 'Fat-burning workouts',
      loseBenefit3: 'Macronutrient control',
      gain: 'Gain mass',
      gainDesc: 'Increase muscle mass',
      gainBenefit1: 'Calorie surplus',
      gainBenefit2: 'Strength training',
      gainBenefit3: 'Protein increase',
      maintain: 'Maintain shape',
      maintainDesc: 'Maintain current weight',
      maintainBenefit1: 'Calorie balance',
      maintainBenefit2: 'Regular workouts',
      maintainBenefit3: 'Healthy eating',
      info: "Don't worry! You can change your goal at any time in settings",
    },
    targetWeight: {
      titleLose: 'What weight do you want to lose to?',
      titleGain: 'What weight do you want to gain to?',
      titleMaintain: 'What is your target weight?',
      subtitle: 'Set a realistic goal',
      placeholder: '65',
      next: 'Next',
      errorEmpty: 'Enter target weight',
      errorInvalid: 'Enter a valid value',
      errorLowerThanCurrent: 'Target weight must be lower than current',
      errorHigherThanCurrent: 'Target weight must be higher than current',
    },
    speed: {
      titleLose: 'Weight loss speed',
      subtitleLose: 'Choose the rate of weight loss',
      titleGain: 'Mass gain speed',
      subtitleGain: 'Choose the rate of weight gain',
      titleMaintain: 'Maintaining shape',
      subtitleMaintain: 'Choose acceptable weight fluctuations',
      slow: 'Slow',
      slowSubtitle: 'Comfortable pace',
      slowChange: '±0.25 kg',
      moderate: 'Moderate',
      moderateSubtitle: 'Optimal balance',
      moderateChange: '±0.5 kg',
      fast: 'Fast',
      fastSubtitle: 'Intensive approach',
      fastChange: '±0.75 kg',
      weekly: 'per week',
      recommendation: 'Expert recommendation',
      tipLose: 'We recommend a moderate pace for sustainable results without harm to health',
      tipGain: 'Slow mass gain ensures more muscle and less fat',
      tipMaintain: 'Small weight fluctuations are normal when maintaining shape',
      info: 'The chosen pace affects your daily meal and workout plan',
    },
    diet: {
      title: 'Your diet type',
      subtitle: 'Choose a diet style for personalized recipes',
      classic: 'Balanced nutrition',
      classicDesc: 'Varied diet without restrictions',
      classicTags: ['Meat', 'Fish', 'Vegetables', 'Fruits'],
      vegetarian: 'Vegetarianism',
      vegetarianDesc: 'No meat or fish',
      vegetarianTags: ['Eggs', 'Dairy', 'Vegetables', 'Grains'],
      vegan: 'Veganism',
      veganDesc: 'Plant-based only',
      veganTags: ['Plants', 'Nuts', 'Cereals', 'Legumes'],
      keto: 'Keto diet',
      ketoDesc: 'Low-carb nutrition',
      ketoTags: ['Fats', 'Proteins', 'Low carbs'],
      paleo: 'Paleo',
      paleoDesc: 'Ancestral nutrition',
      paleoTags: ['Meat', 'Vegetables', 'Nuts', 'Seeds'],
      mediterranean: 'Mediterranean',
      mediterraneanDesc: 'Fish, olive oil, vegetables',
      mediterraneanTags: ['Fish', 'Olive oil', 'Vegetables'],
      other: 'Other',
      otherDesc: 'Individual meal plan',
      otherTags: ['Custom approach', 'Personalization'],
      info: 'We will select recipes and macronutrients according to your diet style',
    },
    activityLevel: {
      title: 'How active are you?',
      subtitle: 'This will help us calculate your daily calorie needs',
      low: 'Low activity',
      lowDesc: 'Sedentary lifestyle, little movement',
      moderate: 'Moderate activity',
      moderateDesc: 'Light exercise 1-3 times per week',
      high: 'High activity',
      highDesc: 'Moderate exercise 3-5 times per week',
      veryHigh: 'Very high activity',
      veryHighDesc: 'Intense exercise 6-7 times per week',
    },
    results: {
      title: 'Your plan is ready!',
      subtitle: 'Based on your data, we created an individual plan',
      currentWeight: 'Your current weight',
      targetWeight: 'Target weight',
      dailyCalories: 'Daily calorie intake',
      workoutsPerWeek: 'Workouts per week',
      successStories: 'Success stories from our users',
      story1: '"In 3 months I lost 12 kg and feel amazing! The app helped me control calories and achieve my goal."',
      author1: '- Alexey, -12 kg',
      story2: '"I always dreamed of being in shape. With this app I gained healthy weight and muscle mass!"',
      author2: '- Maria, +8 kg',
      saveContinue: 'Save and continue',
      continueRegister: 'Continue to registration',
      weightUnit: 'kg',
      kcalUnit: 'kcal',
    },
    signup: {
      title: 'Enter phone number',
      subtitle: 'We will send you a verification code',
      phoneLabel: 'Phone number',
      phonePlaceholder: '+7 (999) 123-45-67',
      phoneError: 'Enter phone number',
      phoneErrorFormat: 'Invalid phone number format',
      getCode: 'Get code',
      sending: 'Sending...',
      googleSignUp: 'Sign up with Google',
      appleSignUp: 'Sign up with Apple ID',
    },
    googleLoading: {
      creatingAccount: 'Creating your account...',
      loadingData: 'Loading data...',
      pleaseWait: 'Please wait',
      almostReady: 'Almost ready',
    },
    verification: {
      title: 'Enter code',
      subtitle: 'We sent a verification code to WhatsApp',
      confirm: 'Confirm',
      checking: 'Checking...',
      codeError: 'Enter 6-digit code',
      codeInvalid: 'Invalid code',
      codeInvalidDesc: 'Check the code and try again',
      resendText: "Didn't receive code? ",
      resendLink: 'Send again',
      resendCooldown: 'Send again in',
      resendCooldownSeconds: 's',
      resendError: 'Failed to resend code.',
      registrationError: 'Registration error',
      registrationErrorDesc: 'Failed to create account',
      loginError: 'Login error',
      loginErrorDesc: 'Failed to log in',
      verifyError: 'An error occurred while verifying the code',
    },
    login: {
      title: 'Welcome back!',
      subtitle: 'Log in to your account to continue your journey',
      phoneLabel: 'Phone number',
      phonePlaceholder: '+7 (999) 123-45-67',
      phoneError: 'Enter phone number',
      phoneErrorFormat: 'Invalid phone number format',
      loginButton: 'Log in',
      loggingIn: 'Logging in...',
      noAccount: "Don't have an account? ",
      register: 'Register',
      whatsappError: 'Failed to send code via WhatsApp. Check API settings.',
      codeError: 'Server did not return verification code. Please try again later.',
      connectionError: 'An error occurred while preparing login. Check your internet connection.',
      or: 'or',
      googleSignIn: 'Sign in with Google',
      appleSignIn: 'Sign in with Apple ID',
    },
    profile: {
      tabMe: 'Me',
      tabFriends: 'Friends',
      languageSubtitle: 'Choose a comfortable app language',
      goal: 'Goal',
      stability: 'Stability',
      stats: 'Stats',
      weightProgress: 'Weight progress',
      weightProgressSubtitle: 'Stay on track with your plan and adjust in time.',
      previousWeight: 'Previous weight',
      currentWeight: 'Current weight',
      remaining: 'Remaining',
      target: 'Target',
      start: 'Start',
      updateWeight: 'Update weight',
      newWeight: 'New weight',
      bodyTransform: 'Body transformation',
      bodyTransformSubtitle: 'AI will show how your result will look.',
      parameters: 'Parameters',
      personalData: 'Personal data',
      height: 'Height',
      gender: 'Gender',
      activity: 'Activity',
      nutrition: 'Nutrition',
      editData: 'Edit data',
      logout: 'Log out',
      logoutConfirm: 'Log out',
      logoutConfirmText: 'Are you sure you want to log out?',
      cancel: 'Cancel',
      logoutButton: 'Log out',
      deleteAccount: 'Delete account',
      deleteAccountConfirm: 'Account deletion',
      deleteAccountConfirmText: 'Are you sure you want to delete your account? This action is irreversible, all your data will be permanently deleted.',
      deleteAccountButton: 'Delete',
      friendsProgress: 'Friends progress',
      friendsProgressSubtitle: 'Support each other and track team activity.',
      inviteFriends: 'Invite friends',
      inviteFriendsSubtitle: 'Share progress and train together.',
      myCode: 'My code',
      copy: 'Copy',
      copied: 'Copied',
      friendCode: 'Friend code',
      accept: 'Accept',
      accepting: '...',
      inviteSuccess: '✅ Done! You are now friends.',
      inviteError: 'Failed to accept invitation',
      inviteFailed: 'Failed to accept invitation',
      enterCode: 'Enter code',
      enterCodeText: 'Please enter invitation code first.',
      codeFromLink: 'Code from link',
      noFriends: 'No friends yet',
      noFriendsSubtitle: 'Share the link to train together.',
      loadingError: 'Loading error',
      planProgress: 'Plan progress',
      currentWeightLabel: 'Current weight',
      workoutsRemaining: 'Workouts remaining',
      caloriesPerDay: 'kcal/day',
      caloriesByPlan: 'kcal by plan',
      weightModalTitle: 'Update weight',
      weightModalSubtitle: 'Current weight',
      weightModalSave: 'Save',
      weightModalSaving: 'Saving...',
      weightModalCancel: 'Cancel',
      weightUpdated: 'Weight updated!',
      weightUpdateError: 'Error',
      weightUpdateErrorText: 'Failed to update weight',
      weightError: 'Enter valid weight (1-300 kg)',
      weightUnit: 'kg',
      loadingProfile: 'Loading profile...',
      shareMessage: 'Let\'s lose weight together with BioSlim!💪',
      shareCodeLabel: 'My invitation code',
      codeCopied: 'Invitation code',
      codeCopiedText: 'Share this code with your friend',
      supportBadge: 'Support',
      supportTitle: 'Need help?',
      supportSubtitle: 'Describe the issue and we will reply as soon as possible.',
      supportButton: 'Message support',
      notifications: 'Notifications',
      notificationsSubtitle: 'Get reminders about meals and workouts',
      notificationsEnabled: 'Enabled',
      notificationsDisabled: 'Disabled',
      notificationsPermissionDenied: 'Notifications are disabled. Enable them in system settings.',
    },
    leaderboard: {
      title: 'Leaders',
      subtitle: 'Top users by streak',
      loading: 'Loading...',
      loadingError: 'Loading error',
      retry: 'Retry',
      empty: 'Leaderboard is empty',
      emptySubtitle: 'Be the first in the top!',
      you: 'You',
      days: 'days',
      yourPosition: 'Your position',
      user: 'User',
      points: 'pts',
    },
    support: {
      title: 'Support',
      back: 'Back',
      subtitle: 'Describe your issue and we will reply shortly.',
      subjectLabel: 'Subject',
      subjectHint: 'Short summary of your request',
      messageLabel: 'Message',
      messageHint: 'Share details about what happened',
      emailLabel: 'Contact email (optional)',
      button: 'Send message',
      sending: 'Sending...',
      success: 'Message sent.',
      description: 'We will contact you shortly.',
      error: 'Failed to send request. Please try again later.',
      validation: {
        subjectRequired: 'Please enter a subject.',
        subjectTooLong: 'Subject is too long (max 128 chars).',
        messageRequired: 'Please describe your issue.',
        messageTooLong: 'Message exceeds the 3000 character limit.',
        emailInvalid: 'Enter a valid email address.',
      },
    },
    editProfile: {
      title: 'Edit profile',
      subtitle: 'Update your data for more accurate recommendations',
      mainInfo: 'Main information',
      name: 'Name',
      namePlaceholder: 'Your name',
      gender: 'Gender',
      physicalParams: 'Physical parameters',
      height: 'Height (cm)',
      heightPlaceholder: '180',
      currentWeight: 'Current weight (kg)',
      currentWeightPlaceholder: '75',
      targetWeight: 'Target weight (kg)',
      targetWeightPlaceholder: '70',
      goalsActivity: 'Goals and activity',
      goal: 'Goal',
      speed: 'Speed',
      activityLevel: 'Activity level',
      nutrition: 'Nutrition',
      dietType: 'Diet type',
      weightFluctuation: 'Weight fluctuation',
      save: 'Save changes',
      saving: '⏳ Saving...',
      success: 'Success! ✓',
      successText: 'Your profile has been updated',
      error: 'Error',
      errorText: 'Failed to update profile',
      saveError: 'An error occurred while saving',
      nameEmpty: 'Name cannot be empty',
      noChanges: 'Notification',
      noChangesText: 'You have not made any changes',
      genderOptions: ['male', 'female'],
      goalOptions: ['weight loss', 'mass gain', 'weight maintenance'],
      speedOptions: ['fast', 'moderate', 'slow'],
      activityOptions: ['low', 'medium', 'high'],
      dietOptions: ['omnivorous', 'vegetarian', 'vegan'],
      fluctuationOptions: ['±1 kg', '±2 kg', '±3 kg', '±5 kg'],
    },
    tabs: {
      notes: 'Notes',
      nutrition: 'Nutrition',
      workouts: 'Workouts',
      friends: 'Friends',
      profile: 'Profile',
      leaders: 'Leaders',
    },
    hints: {
      skip: 'Skip',
      next: 'Next',
      gotIt: 'Got it',
      // Hints for Notes screen
      notesCalendar: {
        title: 'Calendar',
        description: 'Select a date to view data for a specific day',
      },
      notesWater: {
        title: 'Water',
        description: 'Track your water intake. Tap the card to add or change the value',
      },
      notesSleepStress: {
        title: 'Sleep and Stress',
        description: 'Record your sleep quality and stress level for better understanding of your well-being',
      },
      notesNutrition: {
        title: 'Nutrition',
        description: 'Here you can see your nutrition summary for the selected day. Add meals in the "Nutrition" section',
      },
      notesCharts: {
        title: 'Charts',
        description: 'View calorie and other indicator charts to analyze your progress',
      },
      // Hints for Nutrition screen
      nutritionGauge: {
        title: 'Calorie Indicator',
        description: 'Shows how many calories you have consumed from your daily goal',
      },
      nutritionMeals: {
        title: 'Meals',
        description: 'Add dishes to each meal. Tap on a meal to add a dish',
      },
      nutritionDatePicker: {
        title: 'Date Selection',
        description: 'Select a date to view nutrition for another day',
      },
      // Hints for Profile screen
      profileSettings: {
        title: 'Settings',
        description: 'Here you can change your data, language, and other settings',
      },
      profileFriends: {
        title: 'Friends',
        description: 'Invite friends and track their progress',
      },
      profileStats: {
        title: 'Statistics',
        description: 'View your statistics and achievements',
      },
      // Hints for Leaderboard screen
      leaderboardRank: {
        title: 'Your Rank',
        description: 'Shows your position in the streak leaderboard',
      },
      leaderboardList: {
        title: 'Leaderboard',
        description: 'List of users with the longest streaks. Maintain daily activity!',
      },
      // Hints for navigation
      navigationScan: {
        title: 'Food Scanner',
        description: 'Tap this button to scan food and add it to your nutrition diary',
      },
      navigationTabs: {
        title: 'Navigation',
        description: 'Use the bottom bar to navigate between app sections',
      },
    },
    workouts: {
      main: {
        title: 'Your workout program',
        subtitle: '{frequency} workouts per week • {goal}',
        noProgram: 'Program not found',
        noProgramDesc: 'Create a personalized workout program',
        createProgram: 'Create program',
        loading: 'Loading workouts...',
        error: 'Loading error',
        errorDesc: 'Failed to load workout program',
        today: 'Today',
        week: 'Week',
        exercises: 'exercises',
        minutes: 'min',
        completed: 'Completed',
        notCompleted: 'Not completed',
        statsTitle: 'Stats',
        frequencyLabel: 'Workouts per week',
        frequencySubtext: 'based on current plan',
        goalLabel: 'Goal',
        goalSubtext: 'program focus',
        goalFallback: 'Goal not specified',
      },
      detail: {
        intensity: 'Intensity',
        duration: 'Duration',
        calories: 'Calories',
        exercises: 'Exercises',
        equipmentTip: '💡 Tip',
        equipmentTipText: 'If you don\'t have the necessary equipment, replace it with household items: a bag with a bottle instead of dumbbells, a chair for push-ups, etc.',
        low: 'low',
        medium: 'medium',
        high: 'high',
      },
      exercise: {
        sets: 'Sets',
        addSet: 'Add set',
        weight: 'Weight',
        reps: 'Reps',
        rest: 'Rest',
        howToPerform: 'How to perform',
        save: 'Save',
        saving: 'Saving...',
        maxWeight: 'Max weight',
        lastWorkout: 'Last workout',
        kg: 'kg',
        noData: 'No data',
        remove: 'Remove',
        edit: 'Edit',
        equipmentVideoTip: 'If you don\'t have the equipment shown in the video, you can replace it with a water bottle or a weighted bag',
      },
      complete: {
        swipeToComplete: 'Swipe to complete',
        swipeHint: 'Swipe left to right',
        completing: 'Completing...',
        congratulations: 'Congratulations!',
        completed: 'Workout completed!',
        error: 'Error',
        errorDesc: 'Failed to complete workout',
      },
    },
    workoutSurvey: {
      common: {
        continue: 'Continue',
      },
      health: {
        title: 'Connect to\nApple Health',
        subtitle: 'Sync workout and activity data',
        alertTitle: 'Apple Health access',
        alertText: 'To connect Apple Health, allow access in app settings. Open settings?',
        alertCancel: 'Cancel',
        alertOpen: 'Open',
        errorTitle: 'Error',
        errorText: 'Failed to request Apple Health access. You can enable it later in settings.',
        allow: 'Allow',
        skip: 'Skip',
      },
      location: {
        title: 'Where do you work out?',
        subtitle: 'Choose your training location',
        options: {
          home: { title: 'At home', subtitle: 'Home workouts' },
          gym: { title: 'At the gym', subtitle: 'Full equipment access' },
          outdoor: { title: 'Outdoors', subtitle: 'Fresh air workouts' },
        },
      },
      level: {
        title: 'What is your fitness level?',
        subtitle: 'Drag to adjust',
        levels: {
          1: { label: 'Beginner', desc: 'Just starting' },
          2: { label: 'Basic', desc: 'Train occasionally' },
          3: { label: 'Intermediate', desc: 'Train regularly' },
          4: { label: 'Advanced', desc: 'Train often' },
          5: { label: 'Athlete', desc: 'Professional level' },
        },
      },
      muscles: {
        title: 'Which muscle groups to focus on?',
        groups: {
          chest: { title: 'Chest' },
          back: { title: 'Back', subtitle: 'Lats, rhomboids' },
          shoulders: { title: 'Shoulders', subtitle: 'Delts, traps' },
          legs: { title: 'Legs', subtitle: 'Quads, hamstrings' },
          arms: { title: 'Arms', subtitle: 'Biceps, triceps' },
          abs: { title: 'Abs', subtitle: 'Rectus, obliques' },
          glutes: { title: 'Glutes', subtitle: 'Glute max & med' },
        },
      },
      equipment: {
        title: 'What equipment do you have?',
        items: {
          dumbbells: 'Dumbbells',
          barbell: 'Barbell',
          kettlebells: 'Kettlebells',
          resistance_bands: 'Resistance bands',
          pull_up_bar: 'Pull-up bar',
          chair: 'Chair',
          sofa: 'Sofa',
          bag: 'Bag',
          towel: 'Towel',
          yoga_mat: 'Yoga mat',
          jump_rope: 'Jump rope',
          roller: 'Roller',
          wheel_roller: 'Ab wheel',
          bottle: 'Bottle',
          none: 'No equipment',
        },
      },
      frequency: {
        title: 'How many times per week do you want to train?',
        subtitle: 'Choose the number of workouts for your plan',
        options: {
          1: '1 time per week',
          2: '2 times per week',
          3: '3 times per week',
          4: '4 times per week',
          5: '5 times per week',
          6: '6 times per week',
          7: '7 times per week',
        },
        generating: 'Generating workout...',
        generateAction: 'Generate plan',
        progressStart: 'Starting generation...',
        progressAnalyze: 'Analyzing your data...',
        progressForm: 'Building your plan...',
        progressDone: 'Done!',
        authRequired: 'Authorization required to generate a program',
        errorTitle: 'Error',
        errorGenerate: 'Failed to generate workout',
      },
      complete: {
        progressStart: 'Starting generation...',
        progressAnalyze: 'Analyzing your data...',
        progressSelect: 'Selecting exercises...',
        progressForm: 'Building your plan...',
        progressOptimize: 'Optimizing load...',
        progressAlmost: 'Almost there...',
        progressDone: 'Done!',
        errorGenerate: 'Failed to generate workout',
      },
    },
    foodScanner: {
      title: 'Scan food',
      subtitle: 'Point camera at dish',
      takePhoto: 'Take photo',
      chooseFromGallery: 'Choose from gallery',
      permissionRequired: 'Permission required',
      permissionDesc: 'Allow camera access to continue',
      analyzing: 'Scanning...',
      error: 'Error',
      errorDesc: 'Failed to analyze image. Try another photo.',
      loadingCamera: 'Loading camera...',
      cameraAccess: 'Camera access',
      cameraAccessDesc: 'Allow camera access to scan food',
      allowAccess: 'Allow access',
    },
    foodAnalysis: {
      title: 'Food analysis',
      portion: 'Portion',
      per100g: '100g',
      calories: 'Calories',
      protein: 'Protein',
      fat: 'Fat',
      carbs: 'Carbs',
      save: 'Save',
      saving: 'Saving...',
      saved: 'Saved',
      edit: 'Edit',
      cancel: 'Cancel',
      selectMealType: 'Select meal type',
      name: 'Product name',
      portionSize: 'Portion (g)',
      error: 'Error',
      errorDesc: 'Failed to save data',
      success: 'Success',
      successDesc: 'Data saved',
      dataError: 'Data error',
      back: 'Back',
      analysisErrorDesc: 'Failed to analyze description. Try to clarify details.',
      analysisError: 'An error occurred during analysis',
      dish: 'Dish',
      saveError: 'Failed to save dish. Try again.',
      fiber: 'Fiber',
      sugar: 'Sugar',
      sodium: 'Sodium',
      cholesterol: 'Cholesterol',
      existingBannerTitle: 'This dish is already in diary',
      existingBannerSubtitle: 'You can update saved data if something has changed.',
      resultsTitle: 'Analysis results',
      checking: 'Checking...',
      updateEntry: 'Update entry',
      addToDiary: 'Add to diary',
      addedToPastDate: 'Food successfully added to diary for {date}',
      proteinShort: 'P',
      fatShort: 'F',
      carbsShort: 'C',
    },
    addMeal: {
      title: 'Add dish',
      subtitle: 'Take a photo of food or choose from gallery',
      takePhoto: 'Take photo',
      takePhotoDesc: 'Open camera and take a photo of dish',
      chooseFromGallery: 'Choose from gallery',
      chooseFromGalleryDesc: 'Upload ready photo from gallery',
      permissionRequired: 'Permission required',
      permissionDesc: 'Allow camera access to continue',
      analyzing: 'Analyzing dish...',
      analyzingSubtitle: 'AI determines calories and nutrients',
      error: 'Error',
      errorDesc: 'Failed to analyze image',
      manualEntry: 'Add manually',
      manualEntryDesc: 'Enter data yourself',
      tipsTitle: '💡 Tips for better results:',
      tip1: 'Take photos of dish in good lighting',
      tip2: 'Show the whole dish',
      tip3: 'Avoid blurry photos',
      tip4: 'Try not to cover food with hands',
    },
    addManualMeal: {
      title: 'Describe the dish',
      analyzing: 'Analyzing...',
      analyzingSubtitle: 'AI determines calories and nutrients',
      subtitle: 'Tap the button and describe the dish by voice',
      subtitleManual: 'Enter dish description',
      inputLabel: 'What did you eat?',
      placeholder: 'For example: scrambled eggs from 3 eggs',
      examplesTitle: 'Or choose an example:',
      tipsTitle: '💡 For better results:',
      tip1: 'Specify weight or quantity (e.g., "200g", "2 pcs")',
      tip2: 'Describe the cooking method (fried, boiled)',
      tip3: 'Add main ingredients',
      analyze: 'Analyze',
      errorDescription: 'Enter dish description',
      errorLogin: 'Login required',
      errorAnalyze: 'Failed to analyze description. Try to clarify details.',
      tapToRecord: 'Tap to record',
      tapToRecordAgain: 'Tap to record again',
      showManualInput: '✏️ Enter manually',
      hideManualInput: 'Hide manual input',
      voiceMode: 'Voice Dictation',
      voiceModeDesc: 'Describe the dish by voice',
      manualMode: 'Manual Input',
      manualModeDesc: 'Enter description manually',
      backToSelection: '← Choose another method',
      examples: [
        '🍳 3 eggs scrambled',
        '🥗 Greek salad',
        '🍗 Chicken breast 200g',
        '🍚 Rice with vegetables',
        '🥤 Protein shake',
      ],
    },
    voiceDictation: {
      permissionRequired: 'Permission Required',
      permissionMessage: 'Microphone permission is required for voice dictation',
      permissionError: 'Failed to get microphone permission',
      error: 'Error',
      recordError: 'Failed to start recording',
      stopError: 'Failed to stop recording',
      transcribeError: 'Failed to transcribe speech',
      playError: 'Failed to play recording',
      loginRequired: 'Login required',
      transcribing: 'Transcribing speech...',
      recording: 'Recording...',
      placeholder: 'Tap the orange circle to start recording',
      cancel: 'Cancel',
      save: 'Save',
    },
    selectMealType: {
      title: 'Select meal type',
      subtitle: 'Which meal would you like to add a dish to?',
      breakfast: 'Breakfast',
      breakfastDesc: 'Morning meal',
      lunch: 'Lunch',
      lunchDesc: 'Daytime meal',
      snack: 'Snack',
      snackDesc: 'Light snack',
      dinner: 'Dinner',
      dinnerDesc: 'Evening meal',
    },
    bodyTransform: {
      title: 'Body transformation',
      mainTitle: 'What do you want to become?',
      subtitle: 'Upload a photo and select your desired weight',
      currentWeightLabel: 'Your current weight',
      goalPrompt: 'Do you want to gain mass or lose weight?',
      gainMuscle: 'Gain muscle',
      loseWeight: 'Lose weight',
      errorNoGoal: 'Select a goal: gain mass or lose weight',
      generating: 'Generating transformation...',
      changePhoto: 'Change photo',
      uploadFromGallery: 'Upload from gallery',
      takePhoto: 'Take photo',
      processingImage: 'Processing image...',
      desiredWeight: 'Desired weight',
      range: 'Range',
      rangeHint: 'Range: {min} - {max} kg',
      createTransform: 'Create transformation',
      error: 'Error',
      errorBase64: 'Failed to get Base64 image after processing.',
      errorProcessing: 'Failed to process image.',
      permissionRequired: 'Permission required',
      permissionGallery: 'Please allow access to gallery',
      permissionCamera: 'Please allow access to camera',
      errorNoPhoto: 'Please select a photo',
      errorSameWeight: 'Select a different weight for transformation',
      errorNoAuth: 'You need to log in',
      photoNotSuitable: 'Photo not suitable',
      photoNotSuitableText: 'Failed to build transformation from this photo.\n\nTry taking a new photo: full body, good lighting, facing the camera, without strong shadows and glare.',
      photoNotSuitableError: 'Failed to get response from server for this photo.\n\nMost likely the frame didn\'t work. Try taking a new photo: full body, good lighting, without strong shadows and blur.',
      weightUnit: 'kg',
      apiStyle: 'realistic photography, soft light',
    },
    bodyTransformResult: {
      title: 'Result',
      mainTitle: 'Your transformation',
      subtitleLose: 'This is how you will look after losing weight',
      subtitleGain: 'This is how you will look after gaining weight',
      current: 'Current',
      target: 'Target',
      change: 'Change',
      comparison: 'Comparison',
      result: 'Result',
      before: 'Before',
      after: 'After',
      info: 'This is an AI-based visualization. Actual results depend on many factors.',
      startJourney: 'Start your journey',
      tryAnotherWeight: 'Try another weight',
      shareMessage: 'My transformation: {current}kg → {target}kg ({delta})',
      shareMessageSimple: 'My transformation in BioSlim. Try it yourself!',
      weightUnit: 'kg',
    },
    notes: {
      title: 'Notes',
      subtitle: 'Track your progress',
      nutritionSummary: 'Nutrition summary',
      calories: 'Calories',
      proteins: 'Proteins',
      fats: 'Fats',
      carbs: 'Carbs',
      totalPerDay: 'Total per day',
      addMeal: 'Add meals to see daily summary.',
      whatYouAte: 'What you ate',
      openInNutrition: 'Open in nutrition ›',
      addMealEmpty: 'Add a meal to see nutrition details for this day.',
      meals: {
        breakfast: 'Breakfast',
        lunch: 'Lunch',
        snack: 'Snack',
        dinner: 'Dinner',
      },
      moreDishes: 'and {count} more {plural}',
      dish: 'dish',
      dishes: 'dishes',
      gramsUnit: 'g',
      mgUnit: 'mg',
      water: 'Water',
      waterMarked: 'Marked today',
      waterClick: 'Tap to change',
      sleep: 'Sleep',
      stress: 'Stress',
      sleepStress: 'Sleep and stress',
      sleepStressMarked: 'Marked today',
      daysRemaining: '{days} {plural} remaining',
      day: 'day',
      days: 'days',
      dayPlural: 'days',
      sleepStressClick: 'Tap to change',
      sleepStressClickToRate: 'Tap to rate',
      tipTitle: '💡 Tip of the day',
      tipDefault: 'Fill in sleep and stress data to get personalized recommendations.',
      tipSleep: '💤 Based on your sleep level, we recommend increasing protein intake by 15-20g for better recovery.',
      tipStress: '🧘 High stress level. We recommend: meditation, more vegetables and fiber, magnesium intake.',
      tipLowSleepStress: '⚠️ Low sleep and high stress. Reduce training intensity and increase rest time.',
      tipGreat: '🎉 Great indicators! You can increase training intensity for faster progress.',
      tipGood: '✨ Good indicators! Keep maintaining a healthy sleep and stress routine.',
      loading: 'Loading...',
      wellnessLabels: {
        sleep: {
          perfect: 'Perfect',
          excellent: 'Excellent',
          good: 'Good',
          average: 'Average',
          bad: 'Bad',
          terrible: 'Terrible',
        },
        stress: {
          panic: 'Panic',
          stress: 'Stress',
          tense: 'Tense',
          normal: 'Normal',
          relaxed: 'Relaxed',
          calm: 'Calm',
        },
      },
      wellnessFormat: '{sleep}h sleep • {stress} stress',
      health: {
        title: 'Apple Health',
        titleAndroid: 'Health Connect',
        sync: 'Syncing data...',
        updated: 'Updated {time}',
        connect: 'Connect {platform} to see activity',
        connectToSee: 'Connect {platform} to see training data',
        connectButton: 'Connect',
        refresh: '↻',
        stats: {
          steps: 'Steps',
          distance: 'Distance',
          energy: 'Energy',
          mindful: 'Meditation',
          heartRate: 'Average heart rate',
        },
        units: {
          steps: 'steps',
          km: 'km',
          kcal: 'kcal',
          min: 'min',
          bpm: 'bpm',
        },
        timeAgo: {
          justNow: 'just now',
          minutesAgo: '{count} min ago',
          hoursAgo: '{count} h ago',
          longAgo: 'long ago',
        },
        errors: {
          platformNotAvailable: '{platform} is not available on this platform',
          failedToGetData: 'Failed to get data from {platform}',
        },
      },
      calendar: {
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        daysFromSunday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      },
      daysShort: 'days',
      waterModal: {
        title: '💧 Water',
        instruction: 'Swipe up/down on the tank to change the level',
        current: 'CURRENT',
        goal: 'GOAL',
        save: 'Save',
      },
      sleepStressModal: {
        title: 'Sleep and stress',
        sleepTitle: 'How many hours did you sleep?',
        stressTitle: 'Stress level?',
        save: 'Save',
        hours: 'h',
        outOf10: 'out of 10',
        options: {
          sleep: {
            terrible: 'Terrible',
            bad: 'Bad',
            average: 'Average',
            good: 'Good',
            excellent: 'Excellent',
            perfect: 'Perfect',
          },
          stress: {
            calm: 'Calm',
            relaxed: 'Relaxed',
            normal: 'Normal',
            tense: 'Tense',
            stress: 'Stress',
            panic: 'Panic',
          },
        },
      },
      caloriesChart: {
        average: 'On average',
        kcal: 'Kcal',
        months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      },
      wellnessStats: 'Condition',
      noWellnessData: 'No data for selected period',
      trackWaterSleepStress: 'Track water, sleep and stress every day',
      streak: {
        title: 'Streak',
        start: 'Start your streak',
        day: 'day',
        dayPlural: 'days',
        daysPlural: 'days',
        info: {
          title: 'How does streak work?',
          rulesTitle: 'Rules:',
          button: 'Got it',
          note: 'Streak is automatically updated every 10 minutes. The plan completion for yesterday is checked.',
          muscleGain: {
            description: 'For muscle gain, streak is considered completed if you met your calorie plan, not lower than 250 kcal from your daily norm.',
            rule1: 'Meet your calorie plan',
            rule2: 'Not lower than 250 kcal from norm',
            rule3: '1 day = 1 point',
          },
          weightLoss: {
            description: 'For weight loss, streak is considered completed if you did not exceed your plan by more than 250 kcal from your daily norm. It is also important that you scanned food at least 3 times per day.',
            rule1: 'Do not exceed plan by more than 250 kcal',
            rule2: 'Scan food at least 3 times per day',
            rule3: '1 day = 1 point',
          },
          default: {
            description: 'Streak tracks your daily calorie plan completion.',
            rule1: 'Meet your calorie plan',
            rule2: '1 day = 1 point',
          },
        },
      },
    },
    missedPlan: {
      title: 'Plan not completed',
      subtitle: 'You did not complete the plan for the following day:',
      message: "Don't worry! Keep moving towards your goal. Every day is a new opportunity.",
      button: 'Got it',
    },
    recipes: {
      title: 'Recipes from your products',
      subtitle: 'Take a photo of products or upload a photo — we will suggest recipes that match your goal and nutrition.',
      photo: 'Photo',
      gallery: 'Gallery',
      manual: 'Manual',
      manualPlaceholder: 'For example: chicken breast, tomatoes, onion, olive oil, garlic',
      forYourGoals: 'For your goals',
      goal: 'Goal',
      dietType: 'Diet type',
      mealType: 'Meal',
      comment: 'Comment (optional)',
      commentPlaceholder: 'For example: want something light without dairy products',
      additionalIngredients: 'Additional ingredients',
      findRecipes: 'Find recipes',
      loading: 'Finding recipes...',
      loadingSubtext: 'Analyzing your products',
      goals: {
        fatLoss: 'Fat loss',
        muscleGain: 'Muscle gain',
        maintenance: 'Maintenance',
      },
      diets: {
        omnivore: 'Omnivore',
        vegetarian: 'Vegetarian',
        vegan: 'Vegan',
        keto: 'Keto',
        pescatarian: 'Pescatarian',
      },
      ingredients: {
        meat: 'meat',
        potato: 'potato',
        onion: 'onion',
        flour: 'flour',
        carrot: 'carrot',
      },
      errors: {
        permission: 'Permission required',
        permissionDesc: 'Please allow access to camera/gallery',
        imageError: 'Error',
        imageErrorDesc: 'Failed to load image',
        loginRequired: 'Error',
        loginRequiredDesc: 'You need to log in',
        addData: 'Add data',
        addDataDesc: 'Add a photo of products or describe them in text',
        findError: 'Error',
        findErrorDesc: 'Failed to find recipes. Try another photo.',
        findErrorRetry: 'Error',
        findErrorRetryDesc: 'Failed to find recipes. Try again.',
      },
    },
    recipesList: {
      title: 'Suitable recipes',
      found: 'Found {count} {plural}',
      recipe: 'recipe',
      recipes2: 'recipes',
      recipes5: 'recipes',
      detectedIngredients: 'Detected ingredients',
      notFound: 'Recipes not found',
      notFoundDesc: 'We could not find recipes based on your products. Try another photo or adjust parameters.',
      back: 'Go back',
      nutrition: 'Nutritional value',
      ingredients: 'Ingredients',
      instructions: 'Instructions',
      loading: 'Finding recipes...',
      loadingSubtext: 'Analyzing your products',
    },
    privacy: {
      consentTitle: 'Privacy\nFirst',
      consentText: 'I agree to the processing of personal data and accept ',
      privacyPolicy: 'Privacy Policy',
      and: ' and ',
      termsOfUse: 'Terms of Use',
      dot: '.',
      nextButton: 'Next',
      saving: 'Saving...',
      error: 'Error',
      errorMessage: 'Failed to save consent. Please try again.',
      backButton: 'Back',
      privacyPolicyTitle: 'Privacy Policy',
      termsTitle: 'Terms of Use',
      privacyPolicyText: `# Privacy Policy

1. General Provisions
This Privacy Policy describes what data we collect, how we use, store, and protect personal data of fitness app users (hereinafter referred to as the "App").

By using the App, the user confirms that they have read and agree to this Privacy Policy.

2. What Data We Collect
We may collect the following categories of data:

2.1 Personal Data
- name or nickname
- profile photo (if added by the user)

2.2 Health and Lifestyle Data
- height, weight
- goals (weight loss, muscle gain, etc.)
- nutrition data (calories, macros)
- water consumption data
- workout progress

2.3 User-Provided Content
- food photos (for calorie analysis)
- text descriptions of food (for macro calculation)
- survey responses

2.4 Social Data
- friends list
- progress data shared with friends

2.5 Technical Data
- device type and OS
- app language
- anonymized app usage data (analytics)

3. How We Use Data
Data is used for:
- calculating calories and macros
- creating personalized workouts
- displaying nutrition, water, and activity progress
- social features (friends, shared progress)
- improving app quality

4. Third-Party Data Sharing
We do not sell users' personal data.

Data may be shared with:
- analytics services (in anonymized form)
- cloud storage services

Data is only shared to the extent necessary for the App to function.

5. Food Photos and Analysis
Food photos are used exclusively for:
- analysis and calculation of calories and macros

We do not use photos for advertising purposes and do not publish them without user consent.

6. Social Features
The user determines:
- who to add as friends
- what progress will be accessible to friends

Progress information is visible only to users you have granted access to.

7. Data Storage and Protection
We apply reasonable technical and organizational measures to protect data from loss, unauthorized access, and disclosure.

8. User Rights
The user has the right to:
- view and modify their data
- delete their account
- withdraw consent to data processing

9. Policy Changes
We may update this Policy. The current version is always available in the App.`,
      termsText: `# Terms of Use

1. General Terms
These Terms of Use govern the use of the fitness app.

By using the App, the user agrees to the terms of this Agreement.

2. App Purpose
The App provides:
- calorie and macro calculation
- workout recommendations
- nutrition, water, and progress tracking
- social features

The App is not a medical service.

3. Medical Disclaimer
Information and recommendations in the App:
- are for informational purposes only
- are not medical advice

The user uses the App at their own risk.

Before starting workouts, it is recommended to consult with a specialist.

4. User Responsibility
The user agrees to:
- provide accurate data
- use the App lawfully
- not violate the rights of other users

5. Social Features
The user is responsible for:
- content they publish
- communication with other users

Prohibited:
- insults
- spam
- abuse of features

6. Account Blocking
We reserve the right to:
- restrict or block an account
- remove content
in case of violation of these Terms.

7. Intellectual Property
All App materials (design, texts, workouts, algorithms) are our intellectual property.

Copying and distribution are prohibited without permission.

8. Limitation of Liability
We are not responsible for:
- errors in calorie and macro calculations
- injuries or health harm
- losses incurred while using the App

9. Changes to Terms
We may modify these Terms. Continued use means agreement with the updated terms.`,
    },
  },
  kz: {
    welcome: {
      title: 'BioSlim',
      subtitle: 'Мақсаттарыңызға жетудегі\nжеке көмекшіңіз',
      feature1: 'Калорияларды бақылау',
      feature2: 'Жаттығу жоспары',
      feature3: 'Мақсатқа жету',
      startButton: 'Бастау',
      loginText: 'Аккаунтыңыз бар ма? ',
      loginLink: 'Кіру',
    },
    name: {
      title: 'Сіздің атыңыз кім?',
      subtitle: 'Біз сізді жақсырақ білгіміз келеді',
      placeholder: 'Атыңызды енгізіңіз',
      nextButton: 'Келесі',
    },
    age: {
      title: 'Сіз қанша жастасыз?',
      subtitle: 'Бұл бізге жекеленген бағдарлама құруға көмектеседі',
      unit: 'жас',
      continue: 'Жалғастыру',
    },
    niceToMeetYou: {
      greeting: 'Танысқанымызға қуаныштымын,',
    },
    genderTheme: {
      great: 'Тамаша!',
      willSetup: 'Біз сіздің тақырыбыңызды ',
      male: 'ер адамға',
      female: 'әйел адамға',
    },
    language: {
      select: 'Тілді таңдаңыз',
      russian: 'Русский',
      english: 'English',
      kazakh: 'Қазақша',
    },
    returningUser: {
      title: 'Сіз бұрын BioSlim пайдаландыңыз ба?',
      subtitle: 'Егер сізде аккаунт бар болса — кіріңіз. Егер бұл сіздің алғашқы рет болса — тіркелуді жалғастырайық.',
      yesButton: 'Иә, менде аккаунт бар',
      noButton: 'Жоқ, бұл менің алғашқы ретім',
    },
    auth: {
      accountExistsTitle: 'Аккаунт қазірдің өзінде бар',
      accountExistsMessage: 'Сізде осы электрондық поштамен тіркелген аккаунт бар. Сіз бұрынғы аккаунтты пайдалана аласыз немесе оны жаңа кіру деректерімен алмастыра аласыз.',
      useExistingAccount: 'Бұрынғы аккаунтты пайдалану',
      replaceWithNewData: 'Жаңа деректермен алмастыру',
      googleAccountLinked: 'Бұл Google аккаунты профильге тіркелген. Оған кіру керек пе?',
      login: 'Кіру',
      cancel: 'Бас тарту',
      errorLogin: 'Кіру қатесі',
      errorReplace: 'Аккаунт деректерін алмастыру қатесі',
    },
    gender: {
      title: 'Жынысыңызды таңдаңыз',
      subtitle: 'Бұл бізге жекеленген бағдарлама құруға көмектеседі',
      male: 'Ер',
      maleLabel: 'Жігіт',
      maleSubtitle: 'Ерлерге арналған бағдарлама',
      female: 'Әйел',
      femaleLabel: 'Қыз',
      femaleSubtitle: 'Әйелдерге арналған бағдарлама',
      info: '💡 Сіз бұл деректерді кейінірек параметрлерде өзгерте аласыз',
    },
    caloriesMode: {
      description: 'Сіздің жеке дене трансформациясы бағдарламаңызды жасауда',
    },
    goalTime: {
      title: 'Мақсатыңызға жету үшін қажет болады',
      days: 'күн',
      description: 'Қосымша ұсыныстарын сақтай отырып, сіз қалаған нәтижеге жетесіз',
    },
    saveData: {
      message: 'Енді сіздің деректеріңізді сақтайық',
      processing: 'Күте тұрыңыз...',
    },
    subscription: {
      title: 'Барлық мүмкіндіктерді ашыңыз',
      subtitle: 'Қосымшаның барлық функцияларына толық қол жеткізіңіз',
      monthly: 'Айлық',
      yearly: 'Жылдық',
      perMonth: 'айына',
      perYear: 'жылына',
      recommended: 'Ұсынылады',
      save: 'Жеңілдік',
      subscribe: 'Жазылу',
      skip: 'Өткізу',
      continue: 'Жалғастыру',
      loading: 'Жүктелуде...',
      error: 'Қате',
      success: 'Сәтті',
      successMessage: 'Жазылым іске қосылды! Енді сізде барлық функцияларға қол жеткізу бар.',
      initError: 'Жазылым жүйесін бастау сәтсіз аяқталды. Сіз жазылымсыз жалғастыра аласыз.',
      purchaseError: 'Сатып алуды аяқтау сәтсіз аяқталды. Қайталап көріңіз.',
      processingError: 'Сатып алуды өңдеу кезінде қате. Қолдау қызметіне хабарласыңыз.',
      productNotFound: 'Өнім табылмады. Кейінірек қайталап көріңіз.',
      terms: 'Жазылым кезеңнің аяқталуына 24 сағат қалғанға дейін тоқтатылмаса, автоматты түрде жаңартылады. Төлем сіздің iTunes/Google Play есептік жазбасыңызға алынады.',
      feature1: 'Шексіз калория және макронутриенттерді бақылау',
      feature2: 'Жеке жаттығу және тамақтану жоспарлары',
      feature3: 'Жетілдірілген аналитика және статистика',
      feature4: 'Басым қолдау және жаңартулар',
    },
    nutrition: {
      caloriesLabel: 'Сізге тұтыну керек',
      caloriesUnit: 'ккал',
      caloriesDescription: 'күніне мақсатыңызға жету үшін',
      macrosLabel: 'Сіздің макронутриенттеріңіз',
      proteins: 'Ақуыздар',
      proteinsUnit: 'г',
      carbs: 'Көмірсулар',
      carbsUnit: 'г',
      fats: 'Майлар',
      fatsUnit: 'г',
      macrosDescription: 'күніне оңтайлы нәтиже үшін',
      waterLabel: 'Сізге ішу керек',
      waterUnit: 'мл',
      waterDescription: 'су күніне денсаулықты сақтау үшін',
      continue: 'Жалғастыру',
      summary: 'Күнделікті қорытынды',
      startDay: 'Күніңізді бастаңыз',
      addFirstMeal: 'бірінші тағамды қосыңыз',
      remaining: 'Қалды',
      meals: 'Тағамдар',
      noRecords: 'Жазбалар жоқ. Осы тағамға блюдо қосыңыз.',
      portion: 'Порция',
      recipesFromProducts: 'Сіздің өнімдеріңізден рецепттер',
      recipesSubtitle: 'Өнімдердің фотосын түсіріңіз, біз мақсатыңызға сәйкес тағам идеяларын ұсынамыз',
      recipesFromProductsTitle: 'Сіздің өнімдеріңізден рецепттер',
      recipesFromProductsSubtitle: 'Өнімдердің фотосын түсіріңіз немесе фото жүктеңіз — біз мақсатыңызға және тағамдануға мінсіз сәйкес келетін рецепттерді ұсынамыз.',
    },
    workoutActivity: {
      title: 'Белсенділік деңгейі',
      subtitle: 'Аптасына қанша рет спортпен айналысасыз?',
      none: 'Спортпен айналыспаймын',
      noneDesc: 'Нөлден бастау',
      low: 'Аптасына 1-2 рет',
      lowDesc: 'Жеңіл белсенділік',
      medium: 'Аптасына 3-4 рет',
      mediumDesc: 'Орташа белсенділік',
      high: 'Аптасына 5+ рет',
      highDesc: 'Жоғары белсенділік',
      info: '💡 Бұл сіздің күнделікті калория нормасын есептеуге әсер етеді',
    },
    source: {
      title: 'Біз туралы қайдан білдіңіз?',
      subtitle: 'Бұл бізге сіз үшін жақсаруға көмектеседі',
      instagram: 'Instagram',
      instagramDesc: 'Әлеуметтік желі',
      tiktok: 'TikTok',
      tiktokDesc: 'Қысқа бейнелер',
      youtube: 'YouTube',
      youtubeDesc: 'Бейне платформа',
      friend: 'Достардан',
      friendDesc: 'Ұсыныс',
      search: 'Google іздеу',
      searchDesc: 'Іздеу жүйесі',
      other: 'Басқа',
      otherDesc: 'Басқа көз',
      info: '🙏 Пікіріңізге рахмет! Біз әрбір пайдаланушыны бағалаймыз',
    },
    heightWeight: {
      title: 'Сіздің параметрлеріңіз',
      subtitle: 'Дәл есептеу үшін ағымдағы бойыңызды және салмағыңызды енгізіңіз',
      height: 'Бой',
      weight: 'Салмақ',
      heightPlaceholder: '170',
      weightPlaceholder: '70',
      heightUnit: 'см',
      weightUnit: 'кг',
      cmUnit: 'см',
      kgUnit: 'кг',
      bmiLabel: 'Сіздің дене массасы индексі (BMI)',
      bmiSubtitle: 'Бұл бізге сіздің жағдайыңызды жақсырақ түсінуге көмектеседі',
      bmiInfo: 'Дене массасы индексі салмақ пен бойдың сәйкестігін бағалауға көмектеседі',
      underweight: 'Салмақ жетіспейді',
      normal: 'Қалыпты салмақ',
      overweight: 'Артық салмақ',
      obesity: 'Семіздік',
      info: 'Бұл деректер сіздің негізгі калория нормасын және жекеленген ұсыныстарды есептеу үшін қажет',
      continue: 'Жалғастыру',
    },
    goal: {
      title: 'Сіздің басты мақсатыңыз',
      subtitle: 'Жекеленген бағдарлама үшін бағыт таңдаңыз',
      lose: 'Арықтау',
      loseDesc: 'Май пайызын азайту',
      loseBenefit1: 'Калория тапшылығы',
      loseBenefit2: 'Май күйетін жаттығулар',
      loseBenefit3: 'Макронутриенттерді бақылау',
      gain: 'Салмақ қосу',
      gainDesc: 'Бұлшықет массасын ұлғайту',
      gainBenefit1: 'Калория артығы',
      gainBenefit2: 'Күш жаттығулары',
      gainBenefit3: 'Ақуыз көбейту',
      maintain: 'Форманы сақтау',
      maintainDesc: 'Ағымдағы салмақты сақтау',
      maintainBenefit1: 'Калория балансы',
      maintainBenefit2: 'Қалыпты жаттығулар',
      maintainBenefit3: 'Денсаулықты тамақтану',
      info: 'Алаңдамаңыз! Сіз мақсатты кез келген уақытта параметрлерде өзгерте аласыз',
    },
    targetWeight: {
      titleLose: 'Қандай салмаққа дейін арықтағыңыз келеді?',
      titleGain: 'Қандай салмаққа дейін қосуға ниеттенгенсіз?',
      titleMaintain: 'Сіздің мақсатты салмағыңыз қандай?',
      subtitle: 'Реалистік мақсат қойыңыз',
      placeholder: '65',
      next: 'Келесі',
      errorEmpty: 'Мақсаттық салмақты енгізіңіз',
      errorInvalid: 'Дұрыс мәнді енгізіңіз',
      errorLowerThanCurrent: 'Мақсаттық салмақ ағымдағыдан төмен болуы керек',
      errorHigherThanCurrent: 'Мақсаттық салмақ ағымдағыдан жоғары болуы керек',
    },
    speed: {
      titleLose: 'Арықтау жылдамдығы',
      subtitleLose: 'Салмақ азайту темпін таңдаңыз',
      titleGain: 'Салмақ қосу жылдамдығы',
      subtitleGain: 'Салмақ ұлғайту темпін таңдаңыз',
      titleMaintain: 'Форманы сақтау',
      subtitleMaintain: 'Рұқсат етілген салмақ ауытқуларын таңдаңыз',
      slow: 'Баяу',
      slowSubtitle: 'Ыңғайлы темп',
      slowChange: '±0.25 кг',
      moderate: 'Орташа',
      moderateSubtitle: 'Оңтайлы теңгерім',
      moderateChange: '±0.5 кг',
      fast: 'Жылдам',
      fastSubtitle: 'Интенсивті тәсіл',
      fastChange: '±0.75 кг',
      weekly: 'аптасына',
      recommendation: 'Маман ұсынысы',
      tipLose: 'Денсаулыққа зиянсыз тұрақты нәтижелер үшін орташа темпті ұсынамыз',
      tipGain: 'Баяу салмақ қосу көбірек бұлшықет және аз май қамтамасыз етеді',
      tipMaintain: 'Форманы сақтау кезінде шағын салмақ ауытқулары қалыпты',
      info: 'Таңдалған темп сіздің күнделікті тамақтану және жаттығу жоспарыңызға әсер етеді',
    },
    diet: {
      title: 'Сіздің тамақтану түріңіз',
      subtitle: 'Жекеленген рецептер үшін тамақтану стилін таңдаңыз',
      classic: 'Теңгерімді тамақтану',
      classicDesc: 'Шектеусіз әртүрлі рацион',
      classicTags: ['Ет', 'Балық', 'Көкөністер', 'Жемістер'],
      vegetarian: 'Вегетариандық',
      vegetarianDesc: 'Ет пен балықсыз',
      vegetarianTags: ['Жұмыртқа', 'Сүт өнімдері', 'Көкөністер', 'Дәндер'],
      vegan: 'Вегандық',
      veganDesc: 'Тек өсімдік тағамдары',
      veganTags: ['Өсімдіктер', 'Жаңғақтар', 'Астықтар', 'Бұршақтар'],
      keto: 'Кето-диета',
      ketoDesc: 'Төмен көмірсулы тамақтану',
      ketoTags: ['Майлар', 'Ақуыздар', 'Төмен көмірсулар'],
      paleo: 'Палео',
      paleoDesc: 'Ата-бабалар сияқты тамақтану',
      paleoTags: ['Ет', 'Көкөністер', 'Жаңғақтар', 'Тұқымдар'],
      mediterranean: 'Жерорта теңізі',
      mediterraneanDesc: 'Балық, зәйтүн майы, көкөністер',
      mediterraneanTags: ['Балық', 'Зәйтүн майы', 'Көкөністер'],
      other: 'Басқа',
      otherDesc: 'Жеке тамақтану жоспары',
      otherTags: ['Өз тәсілі', 'Жекелендіру'],
      info: 'Біз сіздің тамақтану стиліңізге сәйкес рецептер мен макронутриенттерді таңдаймыз',
    },
    activityLevel: {
      title: 'Сіз қаншалықты белсендісіз?',
      subtitle: 'Бұл бізге күнделікті калория қажеттілігіңізді есептеуге көмектеседі',
      low: 'Төмен белсенділік',
      lowDesc: 'Отырықшы өмір салты, аз қозғалыс',
      moderate: 'Орташа белсенділік',
      moderateDesc: 'Жеңіл жаттығулар аптасына 1-3 рет',
      high: 'Жоғары белсенділік',
      highDesc: 'Орташа жаттығулар аптасына 3-5 рет',
      veryHigh: 'Өте жоғары белсенділік',
      veryHighDesc: 'Қарқынды жаттығулар аптасына 6-7 рет',
    },
    results: {
      title: 'Сіздің жоспарыңыз дайын!',
      subtitle: 'Сіздің деректеріңізге сүйене отырып, біз жекеленген жоспар құрдық',
      currentWeight: 'Сіздің ағымдағы салмағыңыз',
      targetWeight: 'Мақсатты салмақ',
      dailyCalories: 'Күнделікті калория нормасы',
      workoutsPerWeek: 'Аптасына жаттығулар',
      successStories: 'Біздің пайдаланушылардың табыс тарихтары',
      story1: '"3 ай ішінде мен 12 кг арықтадым және өзімді керемет сезінемін! Қосымша калорияларды бақылауға және мақсатыма жетуге көмектесті."',
      author1: '- Алексей, -12 кг',
      story2: '"Мен әрдайым формада болуды армандадым. Бұл қосымшамен мен денсаулықты салмақ пен бұлшықет массасын қостым!"',
      author2: '- Мария, +8 кг',
      saveContinue: 'Сақтау және жалғастыру',
      continueRegister: 'Тіркелуге жалғастыру',
      weightUnit: 'кг',
      kcalUnit: 'ккал',
    },
    signup: {
      title: 'Телефон нөміріңізді енгізіңіз',
      subtitle: 'Біз сізге растау кодын жібереміз',
      phoneLabel: 'Телефон нөмірі',
      phonePlaceholder: '+7 (999) 123-45-67',
      phoneError: 'Телефон нөміріңізді енгізіңіз',
      phoneErrorFormat: 'Телефон нөмірінің форматы дұрыс емес',
      getCode: 'Код алу',
      sending: 'Жіберілуде...',
      googleSignUp: 'Google арқылы тіркелу',
      appleSignUp: 'Apple ID арқылы тіркелу',
    },
    googleLoading: {
      creatingAccount: 'Аккаунтыңызды жасауда...',
      loadingData: 'Деректерді жүктеуде...',
      pleaseWait: 'Күте тұрыңыз',
      almostReady: 'Дерлік дайын',
    },
    verification: {
      title: 'Кодты енгізіңіз',
      subtitle: 'Біз WhatsApp арқылы растау кодын жібердік',
      confirm: 'Растау',
      checking: 'Тексерілуде...',
      codeError: '6 таңбалы кодты енгізіңіз',
      codeInvalid: 'Код дұрыс емес',
      codeInvalidDesc: 'Кодты тексеріп, қайталаңыз',
      resendText: 'Код келмеді ме? ',
      resendLink: 'Қайта жіберу',
      resendCooldown: 'Қайта жіберу',
      resendCooldownSeconds: 'сек',
      resendError: 'Кодты қайта жіберу сәтсіз аяқталды.',
      registrationError: 'Тіркелу қатесі',
      registrationErrorDesc: 'Аккаунт құру сәтсіз аяқталды',
      loginError: 'Кіру қатесі',
      loginErrorDesc: 'Аккаунтқа кіру сәтсіз аяқталды',
      verifyError: 'Кодты тексеру кезінде қате пайда болды',
    },
    login: {
      title: 'Қайта оралуыңызбен!',
      subtitle: 'Жолыңызды жалғастыру үшін аккаунтыңызға кіріңіз',
      phoneLabel: 'Телефон нөмірі',
      phonePlaceholder: '+7 (999) 123-45-67',
      phoneError: 'Телефон нөміріңізді енгізіңіз',
      phoneErrorFormat: 'Телефон нөмірінің форматы дұрыс емес',
      loginButton: 'Кіру',
      loggingIn: 'Кіруде...',
      noAccount: 'Аккаунтыңыз жоқ па? ',
      register: 'Тіркелу',
      whatsappError: 'WhatsApp арқылы код жіберу сәтсіз аяқталды. API параметрлерін тексеріңіз.',
      codeError: 'Сервер растау кодын қайтармады. Кейінірек қайталаңыз.',
      connectionError: 'Кіру дайындау кезінде қате пайда болды. Интернет байланысын тексеріңіз.',
      or: 'немесе',
      googleSignIn: 'Google арқылы кіру',
      appleSignIn: 'Apple ID арқылы кіру',
    },
    profile: {
      tabMe: 'Мен',
      tabFriends: 'Достар',
      languageSubtitle: 'Қолайлы интерфейс тілін таңдаңыз',
      goal: 'Мақсат',
      stability: 'Тұрақтылық',
      stats: 'Статистика',
      weightProgress: 'Салмақ прогрессі',
      weightProgressSubtitle: 'Жоспарға сәйкес жүріп, уақытында түзетіңіз.',
      previousWeight: 'Алдыңғы салмақ',
      currentWeight: 'Ағымдағы салмақ',
      remaining: 'Қалды',
      target: 'Мақсат',
      start: 'Бастау',
      updateWeight: 'Салмақты жаңарту',
      newWeight: 'Жаңа салмақ',
      bodyTransform: 'Дене трансформациясы',
      bodyTransformSubtitle: 'AI нәтижеңіздің қалай көрінетінін көрсетеді.',
      parameters: 'Параметрлер',
      personalData: 'Жеке деректер',
      height: 'Бой',
      gender: 'Жыныс',
      activity: 'Белсенділік',
      nutrition: 'Тамақтану',
      editData: 'Деректерді өңдеу',
      logout: 'Аккаунттан шығу',
      logoutConfirm: 'Шығу',
      logoutConfirmText: 'Шығуды қалайсыз ба?',
      cancel: 'Болдырмау',
      logoutButton: 'Шығу',
      deleteAccount: 'Аккаунтты жою',
      deleteAccountConfirm: 'Аккаунтты жою',
      deleteAccountConfirmText: 'Аккаунтты жоюды қалайсыз ба? Бұл әрекетті қайтару мүмкін емес, барлық деректеріңіз мәңгілікке жойылады.',
      deleteAccountButton: 'Жою',
      friendsProgress: 'Достардың прогрессі',
      friendsProgressSubtitle: 'Бір-біріңізді қолдап, команда белсенділігін бақылаңыз.',
      inviteFriends: 'Достарды шақыру',
      inviteFriendsSubtitle: 'Прогрессіңізбен бөлісіп, бірге жаттығыңыз.',
      myCode: 'Менің кодым',
      copy: 'Көшіру',
      friendCode: 'Дос коды',
      accept: 'Қабылдау',
      accepting: '...',
      inviteSuccess: '✅ Дайын! Енді сіз достарсыз.',
      inviteError: 'Шақыруды қабылдау сәтсіз аяқталды',
      inviteFailed: 'Шақыруды қабылдау сәтсіз аяқталды',
      enterCode: 'Кодты енгізіңіз',
      enterCodeText: 'Алдымен шақыру кодын енгізіңіз.',
      codeFromLink: 'Сілтемеден код',
      noFriends: 'Әлі достар жоқ',
      noFriendsSubtitle: 'Бірге жаттығу үшін сілтемені бөлісіңіз.',
      loadingError: 'Жүктеу қатесі',
      planProgress: 'Жоспар прогрессі',
      currentWeightLabel: 'Ағымдағы салмақ',
      workoutsRemaining: 'Қалған жаттығулар',
      caloriesPerDay: 'ккал/күн',
      caloriesByPlan: 'жоспар бойынша ккал',
      weightModalTitle: 'Салмақты жаңарту',
      weightModalSubtitle: 'Ағымдағы салмақ',
      weightModalSave: 'Сақтау',
      weightModalSaving: 'Сақталуда...',
      weightModalCancel: 'Болдырмау',
      weightUpdated: 'Салмақ жаңартылды!',
      weightUpdateError: 'Қате',
      weightUpdateErrorText: 'Салмақты жаңарту сәтсіз аяқталды',
      weightError: 'Дұрыс салмақты енгізіңіз (1-300 кг)',
      weightUnit: 'кг',
      loadingProfile: 'Профиль жүктелуде...',
      shareMessage: 'BioSlim-пен бірге салмақ тастаймыз!💪',
      shareCodeLabel: 'Менің шақыру кодым',
      codeCopied: 'Шақыру коды',
      codeCopiedText: 'Бұл коды досыңызбен бөлісіңіз',
      supportBadge: 'Қолдау қызметі',
      supportTitle: 'Көмек керек пе?',
      supportSubtitle: 'Мәселені сипаттаңыз, біз жақын арада жауап береміз.',
      supportButton: 'Қолдауға жазу',
      notifications: 'Хабарландырулар',
      notificationsSubtitle: 'Тағам мен жаттығулар туралы еске салуларды алыңыз',
      notificationsEnabled: 'Қосылған',
      notificationsDisabled: 'Өшірілген',
      notificationsPermissionDenied: 'Хабарландырулар өшірілген. Оларды жүйелік параметрлерде қосыңыз.',
    },
    leaderboard: {
      title: 'Топ',
      subtitle: 'Стрик бойынша топ пайдаланушылар',
      loading: 'Жүктелуде...',
      loadingError: 'Жүктеу қатесі',
      retry: 'Қайталау',
      empty: 'Көшбасшылар тізімі бос',
      emptySubtitle: 'Топта бірінші болыңыз!',
      you: 'Сіз',
      days: 'күн',
      yourPosition: 'Сіздің орныңыз',
      user: 'Пайдаланушы',
      points: 'ұпай',
    },
    support: {
      title: 'Қолдау қызметі',
      back: 'Артқа',
      subtitle: 'Мәселені сипаттап жіберіңіз, біз жақын арада жауап береміз.',
      subjectLabel: 'Тақырып',
      subjectHint: 'Мәселенің қысқаша атауы',
      messageLabel: 'Хабарлама',
      messageHint: 'Не болғанын егжей-тегжейлі түсіндіріңіз',
      emailLabel: 'Байланыс email (міндетті емес)',
      button: 'Хабарды жіберу',
      sending: 'Жіберілуде...',
      success: 'Хабарлама жіберілді.',
      description: 'Жақын уақытта сізге жауап береміз.',
      error: 'Жіберу мүмкін болмады. Кейінірек қайталап көріңіз.',
      validation: {
        subjectRequired: 'Тақырыпты енгізіңіз',
        subjectTooLong: 'Тақырып тым ұзын (макс. 128 таңба)',
        messageRequired: 'Мәселені сипаттаңыз',
        messageTooLong: 'Хабарлама 3000 таңбадан ұзын болмауы керек',
        emailInvalid: 'Дұрыс email енгізіңіз',
      },
    },
    editProfile: {
      title: 'Профильді өңдеу',
      subtitle: 'Дәлірек ұсыныстар үшін деректеріңізді жаңартыңыз',
      mainInfo: 'Негізгі ақпарат',
      name: 'Аты',
      namePlaceholder: 'Сіздің атыңыз',
      gender: 'Жыныс',
      physicalParams: 'Физикалық параметрлер',
      height: 'Бой (см)',
      heightPlaceholder: '180',
      currentWeight: 'Ағымдағы салмақ (кг)',
      currentWeightPlaceholder: '75',
      targetWeight: 'Мақсаттық салмақ (кг)',
      targetWeightPlaceholder: '70',
      goalsActivity: 'Мақсаттар мен белсенділік',
      goal: 'Мақсат',
      speed: 'Жылдамдық',
      activityLevel: 'Белсенділік деңгейі',
      nutrition: 'Тамақтану',
      dietType: 'Тамақтану түрі',
      weightFluctuation: 'Салмақ ауытқуы',
      save: 'Өзгерістерді сақтау',
      saving: '⏳ Сақталуда...',
      success: 'Сәтті! ✓',
      successText: 'Профиліңіз жаңартылды',
      error: 'Қате',
      errorText: 'Профильді жаңарту сәтсіз аяқталды',
      saveError: 'Сақтау кезінде қате пайда болды',
      nameEmpty: 'Аты бос болмауы керек',
      noChanges: 'Хабарландыру',
      noChangesText: 'Сіз ешқандай өзгеріс енгізген жоқсыз',
      genderOptions: ['ер', 'әйел'],
      goalOptions: ['арықтау', 'салмақ арттыру', 'салмақты сақтау'],
      speedOptions: ['жылдам', 'орташа', 'баяу'],
      activityOptions: ['төмен', 'орташа', 'жоғары'],
      dietOptions: ['барлық тағам', 'вегетариандық', 'вегандық'],
      fluctuationOptions: ['±1 кг', '±2 кг', '±3 кг', '±5 кг'],
    },
    tabs: {
      notes: 'Жазбалар',
      nutrition: 'Тағамдану',
      workouts: 'Жаттығулар',
      friends: 'Достар',
      profile: 'Профиль',
      leaders: 'Топ',
    },
    hints: {
      skip: 'Өткізу',
      next: 'Келесі',
      gotIt: 'Түсіндім',
      // Жазбалар экраны үшін кеңестер
      notesCalendar: {
        title: 'Күнтізбе',
        description: 'Белгілі бір күннің деректерін көру үшін күнді таңдаңыз',
      },
      notesWater: {
        title: 'Су',
        description: 'Ішкен су мөлшерін бақылаңыз. Мәнді қосу немесе өзгерту үшін карточканы басыңыз',
      },
      notesSleepStress: {
        title: 'Ұйқы және стресс',
        description: 'Өзіңіздің жақсы өмір сүруіңізді жақсырақ түсіну үшін ұйқы сапасы мен стресс деңгейін жазыңыз',
      },
      notesNutrition: {
        title: 'Тағамдану',
        description: 'Мұнда таңдалған күнге арналған тағамдану қорытындысы көрсетіледі. "Тағамдану" бөліміне тағамдар қосыңыз',
      },
      notesCharts: {
        title: 'Графиктер',
        description: 'Прогрессіңізді талдау үшін калориялар мен басқа көрсеткіштердің графиктерін қараңыз',
      },
      // Тағамдану экраны үшін кеңестер
      nutritionGauge: {
        title: 'Калория көрсеткіші',
        description: 'Күнделікті мақсаттан қанша калория тұтынғаныңызды көрсетеді',
      },
      nutritionMeals: {
        title: 'Тағамдар',
        description: 'Әр тағамға блюдо қосыңыз. Тағам қосу үшін тағамды басыңыз',
      },
      nutritionDatePicker: {
        title: 'Күнді таңдау',
        description: 'Басқа күннің тағамдануын көру үшін күнді таңдаңыз',
      },
      // Профиль экраны үшін кеңестер
      profileSettings: {
        title: 'Баптаулар',
        description: 'Мұнда деректеріңізді, тілді және басқа баптауларды өзгерте аласыз',
      },
      profileFriends: {
        title: 'Достар',
        description: 'Достарды шақырыңыз және олардың прогрессін бақылаңыз',
      },
      profileStats: {
        title: 'Статистика',
        description: 'Өз статистикаңызды және жетістіктеріңізді қараңыз',
      },
      // Көшбасшылар экраны үшін кеңестер
      leaderboardRank: {
        title: 'Сіздің рейтингіңіз',
        description: 'Стрик бойынша рейтингтегі орыныңызды көрсетеді',
      },
      leaderboardList: {
        title: 'Рейтинг',
        description: 'Ең ұзын стрикке ие пайдаланушылар тізімі. Күнделікті белсенділікті сақтаңыз!',
      },
      // Навигация үшін кеңестер
      navigationScan: {
        title: 'Тағам сканері',
        description: 'Тағамды сканерлеу және оны тағамдану күнделігіне қосу үшін осы батырманы басыңыз',
      },
      navigationTabs: {
        title: 'Навигация',
        description: 'Қолданба бөлімдері арасында навигациялау үшін төменгі панельді пайдаланыңыз',
      },
    },
    workouts: {
      main: {
        title: 'Сіздің жаттығу бағдарламаңыз',
        subtitle: '{frequency} жаттығу аптасына • {goal}',
        noProgram: 'Бағдарлама табылмады',
        noProgramDesc: 'Жекеленген жаттығу бағдарламасын жасаңыз',
        createProgram: 'Бағдарлама жасау',
        loading: 'Жаттығулар жүктелуде...',
        error: 'Жүктеу қатесі',
        errorDesc: 'Жаттығу бағдарламасын жүктеу сәтсіз аяқталды',
        today: 'Бүгін',
        week: 'Апта',
        exercises: 'жаттығу',
        minutes: 'мин',
        completed: 'Орындалды',
        notCompleted: 'Орындалмады',
        statsTitle: 'Статистика',
        frequencyLabel: 'Аптасына жаттығулар',
        frequencySubtext: 'ағымдағы жоспар бойынша',
        goalLabel: 'Мақсат',
        goalSubtext: 'бағдарлама фокусы',
        goalFallback: 'Мақсат көрсетілмеген',
      },
      detail: {
        intensity: 'Интенсивтілік',
        duration: 'Ұзақтығы',
        calories: 'Калориялар',
        exercises: 'Жаттығулар',
        equipmentTip: '💡 Кеңес',
        equipmentTipText: 'Егер сізде қажетті инвентарь жоқ болса, оны үй заттарымен ауыстырыңыз: гантель орнына бөтелкесі бар сөмке, отжимания үшін орындық және т.б.',
        low: 'төмен',
        medium: 'орташа',
        high: 'жоғары',
      },
      exercise: {
        sets: 'Жиынтықтар',
        addSet: 'Жиынтық қосу',
        weight: 'Салмақ',
        reps: 'Қайталаулар',
        rest: 'Демалыс',
        howToPerform: 'Қалай орындауға болады',
        save: 'Сақтау',
        saving: 'Сақталуда...',
        maxWeight: 'Максималды салмақ',
        lastWorkout: 'Соңғы жаттығу',
        kg: 'кг',
        noData: 'Деректер жоқ',
        remove: 'Жою',
        edit: 'Өңдеу',
        equipmentVideoTip: 'Егер сізде видеода көрсетілген инвентарь жоқ болса, оны су бөтелкесі немесе салмақты сөмкеге ауыстыра аласыз',
      },
      complete: {
        swipeToComplete: 'Аяқтау',
        swipeHint: 'Жаттығуды аяқтау үшін батырманы басыңыз',
        completing: 'Аяқталуда...',
        congratulations: 'Құттықтаймыз!',
        completed: 'Жаттығу аяқталды!',
        error: 'Қате',
        errorDesc: 'Жаттығуды аяқтау сәтсіз аяқталды',
      },
    },
    workoutSurvey: {
      common: {
        continue: 'Жалғастыру',
      },
      health: {
        title: 'Apple Health қосу',
        subtitle: 'Жаттығу және белсенділік деректерін синхрондау',
        alertTitle: 'Apple Health рұқсаты',
        alertText: 'Apple Health қосу үшін қолданба баптауларында рұқсат беріңіз. Баптауларды ашу?',
        alertCancel: 'Болдырмау',
        alertOpen: 'Ашу',
        errorTitle: 'Қате',
        errorText: 'Apple Health рұқсатын сұрау сәтсіз аяқталды. Кейін баптаулардан қосуға болады.',
        allow: 'Рұқсат беру',
        skip: 'Өткізу',
      },
      location: {
        title: 'Қайда жаттығасыз?',
        subtitle: 'Жаттығу орнын таңдаңыз',
        options: {
          home: { title: 'Үйде', subtitle: 'Үй жағдайындағы жаттығулар' },
          gym: { title: 'Залда', subtitle: 'Толық жабдыққа қолжетімділік' },
          outdoor: { title: 'Сыртта', subtitle: 'Таза ауада жаттығулар' },
        },
      },
      level: {
        title: 'Физикалық дайындық деңгейіңіз?',
        subtitle: 'Реттеу үшін сырғытыңыз',
        levels: {
          1: { label: 'Бастаушы', desc: 'Жаңа бастадым' },
          2: { label: 'Бастапқы', desc: 'Арасында жаттығамын' },
          3: { label: 'Орташа', desc: 'Үнемі жаттығамын' },
          4: { label: 'Жетілген', desc: 'Жиі жаттығамын' },
          5: { label: 'Атлет', desc: 'Кәсіби деңгей' },
        },
      },
      muscles: {
        title: 'Қай бұлшықет топтарын дамытқыңыз келеді?',
        groups: {
          chest: { title: 'Кеуде' },
          back: { title: 'Арқа', subtitle: 'Кең арқа, ромб тәрізді' },
          shoulders: { title: 'Иық', subtitle: 'Дельта, трапеция' },
          legs: { title: 'Аяқ', subtitle: 'Квадрицепс, жамбас бицепсі' },
          arms: { title: 'Қол', subtitle: 'Бицепс, трицепс' },
          abs: { title: 'Пресс', subtitle: 'Тік, қиғаш бұлшықет' },
          glutes: { title: 'Сан бұлшықеті', subtitle: 'Үлкен, ортаңғы бұлшықет' },
        },
      },
      equipment: {
        title: 'Қандай инвентарь бар?',
        items: {
          dumbbells: 'Гантель',
          barbell: 'Штанга',
          kettlebells: 'Гиря',
          resistance_bands: 'Резеңке ленталар',
          pull_up_bar: 'Турник',
          chair: 'Орындық',
          sofa: 'Диван',
          bag: 'Сөмке',
          towel: 'Сүлгі',
          yoga_mat: 'Йога кілемшесі',
          jump_rope: 'Арқан',
          roller: 'Ролик',
          wheel_roller: 'Пресс дөңгелегі',
          bottle: 'Бөтелке',
          none: 'Инвентарь жоқ',
        },
      },
      frequency: {
        title: 'Аптасына қанша рет жаттығасыз?',
        subtitle: 'Бағдарламаға қажетті жаттығу санын таңдаңыз',
        options: {
          1: 'Аптасына 1 рет',
          2: 'Аптасына 2 рет',
          3: 'Аптасына 3 рет',
          4: 'Аптасына 4 рет',
          5: 'Аптасына 5 рет',
          6: 'Аптасына 6 рет',
          7: 'Аптасына 7 рет',
        },
        generating: 'Жаттығу жасалуда...',
        generateAction: 'Бағдарлама жасау',
        progressStart: 'Генерация басталды...',
        progressAnalyze: 'Деректеріңіз талдануда...',
        progressForm: 'Бағдарлама құрастырылуда...',
        progressDone: 'Дайын!',
        authRequired: 'Бағдарлама генерациясы үшін авторизация қажет',
        errorTitle: 'Қате',
        errorGenerate: 'Жаттығуды генерациялау сәтсіз аяқталды',
      },
      complete: {
        progressStart: 'Генерация басталды...',
        progressAnalyze: 'Деректеріңіз талдануда...',
        progressSelect: 'Жаттығулар таңдалуда...',
        progressForm: 'Бағдарлама құрастырылуда...',
        progressOptimize: 'Жүктеме оңтайлануда...',
        progressAlmost: 'Дерлік дайын...',
        progressDone: 'Дайын!',
        errorGenerate: 'Жаттығуды генерациялау сәтсіз аяқталды',
      },
    },
    foodScanner: {
      title: 'Тағам сканерлеу',
      subtitle: 'Камераны тағамға бағыттаңыз',
      takePhoto: 'Фото түсіру',
      chooseFromGallery: 'Галереядан таңдау',
      permissionRequired: 'Рұқсат қажет',
      permissionDesc: 'Жалғастыру үшін камераға қол жеткізуге рұқсат беріңіз',
      analyzing: 'Сканерлеу...',
      error: 'Қате',
      errorDesc: 'Кескінді талдау сәтсіз аяқталды. Басқа фотоны көріңіз.',
      loadingCamera: 'Камера жүктелуде...',
      cameraAccess: 'Камераға қол жеткізу',
      cameraAccessDesc: 'Тағам сканерлеу үшін камераға қол жеткізуге рұқсат беріңіз',
      allowAccess: 'Рұқсат беру',
    },
    foodAnalysis: {
      title: 'Тағам талдауы',
      portion: 'Порция',
      per100g: '100г',
      calories: 'Калориялар',
      protein: 'Ақуыздар',
      fat: 'Майлар',
      carbs: 'Көмірсулар',
      save: 'Сақтау',
      saving: 'Сақталуда...',
      saved: 'Сақталды',
      edit: 'Өзгерту',
      cancel: 'Болдырмау',
      selectMealType: 'Тағам түрін таңдаңыз',
      name: 'Өнім атауы',
      portionSize: 'Порция (г)',
      error: 'Қате',
      errorDesc: 'Деректерді сақтау сәтсіз аяқталды',
      success: 'Сәтті',
      successDesc: 'Деректер сақталды',
      dataError: 'Деректер қатесі',
      back: 'Артқа',
      analysisErrorDesc: 'Сипаттаманы талдау сәтсіз аяқталды. Детальдарды нақтылаңыз.',
      analysisError: 'Талдау кезінде қате пайда болды',
      dish: 'Тағам',
      saveError: 'Тағамды сақтау сәтсіз аяқталды. Қайталап көріңіз.',
      fiber: 'Талшық',
      sugar: 'Қант',
      sodium: 'Натрий',
      cholesterol: 'Холестерин',
      existingBannerTitle: 'Бұл тағам күнделікте бар',
      existingBannerSubtitle: 'Егер бірдеңе өзгерсе, сақталған деректерді жаңарта аласыз.',
      resultsTitle: 'Талдау нәтижелері',
      checking: 'Тексерілуде...',
      updateEntry: 'Жазбаны жаңарту',
      addToDiary: 'Күнделікке қосу',
      addedToPastDate: 'Тағам {date} күніне күнделікке сәтті қосылды',
      proteinShort: 'А',
      fatShort: 'М',
      carbsShort: 'К',
    },
    addMeal: {
      title: 'Блюдо қосу',
      subtitle: 'Тағамның фотосын түсіріңіз немесе галереядан таңдаңыз',
      takePhoto: 'Фото түсіру',
      takePhotoDesc: 'Камераны ашып, тағамның фотосын түсіріңіз',
      chooseFromGallery: 'Галереядан таңдау',
      chooseFromGalleryDesc: 'Галереядан дайын фотоны жүктеңіз',
      permissionRequired: 'Рұқсат қажет',
      permissionDesc: 'Жалғастыру үшін камераға қол жеткізуге рұқсат беріңіз',
      analyzing: 'Тағамды талдауда...',
      analyzingSubtitle: 'ИИ калориялар мен нутриенттерді анықтайды',
      error: 'Қате',
      errorDesc: 'Кескінді талдау сәтсіз аяқталды',
      manualEntry: 'Қолмен қосу',
      manualEntryDesc: 'Деректерді өзіңіз енгізіңіз',
      tipsTitle: '💡 Жақсы нәтиже үшін кеңестер:',
      tip1: 'Тағамды жақсы жарықтандыруда фотолаңыз',
      tip2: 'Бүкіл тағамды көрсетіңіз',
      tip3: 'Бұлыңғыр фотолардан аулақ болыңыз',
      tip4: 'Тағамды қолмен жабуға тырыспаңыз',
    },
    addManualMeal: {
      title: 'Блюдоны сипаттаңыз',
      analyzing: 'Талдауда...',
      analyzingSubtitle: 'ЖИ калориялар мен нутриенттерді анықтайды',
      subtitle: 'Батырманы басып, тағамды дауыспен сипаттаңыз',
      subtitleManual: 'Тағамның сипаттамасын енгізіңіз',
      inputLabel: 'Не жедіңіз?',
      placeholder: 'Мысалы: 3 жұмыртқадан жасалған қуырылған жұмыртқа',
      examplesTitle: 'Немесе мысалды таңдаңыз:',
      tipsTitle: '💡 Жақсы нәтиже үшін:',
      tip1: 'Салмағын немесе санын көрсетіңіз (мысалы, "200г", "2 дана")',
      tip2: 'Пісіру әдісін сипаттаңыз (қуырылған, пісірілген)',
      tip3: 'Негізгі ингредиенттерді қосыңыз',
      analyze: 'Талдау',
      errorDescription: 'Тағамның сипаттамасын енгізіңіз',
      errorLogin: 'Жүйеге кіру қажет',
      errorAnalyze: 'Сипаттаманы талдау мүмкін болмады. Мәліметтерді нақтылап көріңіз.',
      tapToRecord: 'Жазу үшін басыңыз',
      tapToRecordAgain: 'Жаңа жазба үшін басыңыз',
      showManualInput: '✏️ Қолмен енгізу',
      hideManualInput: 'Қолмен енгізуді жасыру',
      voiceMode: 'Диктовка',
      voiceModeDesc: 'Тағамды дауыспен сипаттаңыз',
      manualMode: 'Қолмен енгізу',
      manualModeDesc: 'Сипаттаманы қолмен енгізіңіз',
      backToSelection: '← Басқа әдісті таңдау',
      examples: [
        '🍳 3 жұмыртқадан жасалған қуырылған жұмыртқа',
        '🥗 Грек салаты',
        '🍗 Тауық еті 200г',
        '🍚 Күріш пен көкөністер',
        '🥤 Протеин коктейлі',
      ],
    },
    voiceDictation: {
      permissionRequired: 'Рұқсат қажет',
      permissionMessage: 'Диктовка үшін микрофонға рұқсат қажет',
      permissionError: 'Микрофонға рұқсат алу мүмкін болмады',
      error: 'Қате',
      recordError: 'Жазбаны бастау мүмкін болмады',
      stopError: 'Жазбаны тоқтату мүмкін болмады',
      transcribeError: 'Сөйлеуді тану мүмкін болмады',
      playError: 'Жазбаны ойнату мүмкін болмады',
      loginRequired: 'Жүйеге кіру қажет',
      transcribing: 'Сөйлеуді тануда...',
      recording: 'Жазба жасалуда...',
      placeholder: 'Жазбаны бастау үшін қызғылт дөңгелекті басыңыз',
      cancel: 'Болдырмау',
      save: 'Сақтау',
    },
    selectMealType: {
      title: 'Тағам түрін таңдаңыз',
      subtitle: 'Қай тағамға блюдо қосқыңыз келеді?',
      breakfast: 'Таңғы ас',
      breakfastDesc: 'Таңғы тағам',
      lunch: 'Түскі ас',
      lunchDesc: 'Күндізгі тағам',
      snack: 'Қосымша ас',
      snackDesc: 'Жеңіл қосымша ас',
      dinner: 'Кешкі ас',
      dinnerDesc: 'Кешкі тағам',
    },
    bodyTransform: {
      title: 'Дене трансформациясы',
      mainTitle: 'Сіз қалай болғыңыз келеді?',
      subtitle: 'Фото жүктеңіз және қалаған салмағыңызды таңдаңыз',
      currentWeightLabel: 'Сіздің ағымдағы салмағыңыз',
      goalPrompt: 'Сіз салмақ қосқыңыз келе ме, әлде арықтағыңыз келе ме?',
      gainMuscle: 'Салмақ қосу',
      loseWeight: 'Арықтау',
      errorNoGoal: 'Мақсатты таңдаңыз: салмақ қосу немесе арықтау',
      generating: 'Трансформация генерациялау...',
      changePhoto: 'Фотоны өзгерту',
      uploadFromGallery: 'Галереядан жүктеу',
      takePhoto: 'Фото түсіру',
      processingImage: 'Кескін өңделуде...',
      desiredWeight: 'Қалаған салмақ',
      range: 'Диапазон',
      rangeHint: 'Диапазон: {min} - {max} кг',
      createTransform: 'Трансформация жасау',
      error: 'Қате',
      errorBase64: 'Өңдеуден кейін Base64 кескінді алу сәтсіз аяқталды.',
      errorProcessing: 'Кескінді өңдеу сәтсіз аяқталды.',
      permissionRequired: 'Рұқсат қажет',
      permissionGallery: 'Галереяға қол жеткізуді рұқсат етіңіз',
      permissionCamera: 'Камераға қол жеткізуді рұқсат етіңіз',
      errorNoPhoto: 'Фото таңдаңыз',
      errorSameWeight: 'Трансформация үшін басқа салмақты таңдаңыз',
      errorNoAuth: 'Жүйеге кіру қажет',
      photoNotSuitable: 'Фото сәйкес келмеді',
      photoNotSuitableText: 'Бұл фото бойынша трансформация құру сәтсіз аяқталды.\n\nҚайта фото түсіруге тырысыңыз: толық дене, жақсы жарықтандыру, камераға қарап, күшті көлеңкелер мен жарқырауларсыз.',
      photoNotSuitableError: 'Бұл фото үшін серверден жауап алу сәтсіз аяқталды.\n\nЕң алдымен кадр сәйкес келмеді. Жаңа фото түсіруге тырысыңыз: толық дене, жақсы жарықтандыру, күшті көлеңкелер мен бұлыңғырлықсыз.',
      weightUnit: 'кг',
      apiStyle: 'реалистичная фотография, мягкий свет',
    },
    bodyTransformResult: {
      title: 'Нәтиже',
      mainTitle: 'Сіздің трансформацияңыз',
      subtitleLose: 'Арықтағаннан кейін сіз осылай көрінесіз',
      subtitleGain: 'Салмақ артқаннан кейін сіз осылай көрінесіз',
      current: 'Қазір',
      target: 'Мақсат',
      change: 'Өзгеріс',
      comparison: 'Салыстыру',
      result: 'Нәтиже',
      before: 'Бұрын',
      after: 'Кейін',
      info: 'Бұл AI негізіндегі визуализация. Нақты нәтиже көптеген факторларға байланысты.',
      startJourney: 'Мақсатқа жол бастау',
      tryAnotherWeight: 'Басқа салмақты көріп көру',
      shareMessage: 'Менің трансформациям: {current}кг → {target}кг ({delta})',
      shareMessageSimple: 'Менің BioSlim трансформациям. Өзіңіз байқап көріңіз!',
      weightUnit: 'кг',
    },
    notes: {
      title: 'Жазбалар',
      subtitle: 'Прогрессіңізді бақылаңыз',
      nutritionSummary: 'Тағамдық қорытынды',
      calories: 'Калориялар',
      proteins: 'Ақуыздар',
      fats: 'Майлар',
      carbs: 'Көмірсулар',
      totalPerDay: 'Күніне барлығы',
      addMeal: 'Күнделікті қорытындыны көру үшін тағамдар қосыңыз.',
      whatYouAte: 'Сіз не жедіңіз',
      openInNutrition: 'Тағамдануда ашу ›',
      addMealEmpty: 'Осы күнге арналған тағамдық мәліметтерді көру үшін тағам қосыңыз.',
      meals: {
        breakfast: 'Таңғы ас',
        lunch: 'Түскі ас',
        snack: 'Қосымша ас',
        dinner: 'Кешкі ас',
      },
      moreDishes: 'және тағы {count} {plural}',
      dish: 'тағам',
      dishes: 'тағам(дар)',
      gramsUnit: 'г',
      mgUnit: 'мг',
      water: 'Су',
      waterMarked: 'Бүгін белгіленді',
      waterClick: 'Өзгерту үшін басыңыз',
      sleep: 'Ұйқы',
      stress: 'Стресс',
      sleepStress: 'Ұйқы және стресс',
      sleepStressMarked: 'Бүгін белгіленді',
      daysRemaining: '{days} {plural} қалды',
      day: 'күн',
      days: 'күн',
      dayPlural: 'күн',
      sleepStressClick: 'Өзгерту үшін басыңыз',
      sleepStressClickToRate: 'Бағалау үшін басыңыз',
      tipTitle: '💡 Күннің кеңесі',
      tipDefault: 'Жеке ұсыныстар алу үшін ұйқы және стресс деректерін толтырыңыз.',
      tipSleep: '💤 Ұйқы деңгейіңізге сүйене отырып, жақсырақ қалпына келу үшін ақуыз тұтынуды 15-20г арттыруды ұсынамыз.',
      tipStress: '🧘 Жоғары стресс деңгейі. Ұсынылады: медитация, көбірек көкөністер мен талшық, магний қабылдау.',
      tipLowSleepStress: '⚠️ Аз ұйқы және жоғары стресс. Жаттығу қарқынын азайтып, демалыс уақытын ұлғайтыңыз.',
      tipGreat: '🎉 Керемет көрсеткіштер! Жылдам прогресс үшін жаттығу қарқынын арттыра аласыз.',
      tipGood: '✨ Жақсы көрсеткіштер! Денсаулықты ұйқы және стресс режимін сақтауды жалғастырыңыз.',
      loading: 'Жүктелуде...',
      wellnessLabels: {
        sleep: {
          perfect: 'Мінсіз',
          excellent: 'Тамаша',
          good: 'Жақсы',
          average: 'Орташа',
          bad: 'Жаман',
          terrible: 'Қорқынышты',
        },
        stress: {
          panic: 'Паника',
          stress: 'Стресс',
          tense: 'Керілген',
          normal: 'Қалыпты',
          relaxed: 'Босаңсыған',
          calm: 'Тыныш',
        },
      },
      wellnessFormat: '{sleep}сағ ұйқы • {stress} стресс',
      health: {
        title: 'Apple Health',
        titleAndroid: 'Health Connect',
        sync: 'Деректер синхрондалуда...',
        updated: 'Жаңартылды {time}',
        connect: 'Белсенділікті көру үшін {platform} қосыңыз',
        connectToSee: 'Жаттығу деректерін көру үшін {platform} қосыңыз',
        connectButton: 'Қосу',
        refresh: '↻',
        stats: {
          steps: 'Қадамдар',
          distance: 'Қашықтық',
          energy: 'Энергия',
          mindful: 'Медитация',
          heartRate: 'Орташа пульс',
        },
        units: {
          steps: 'қадам',
          km: 'км',
          kcal: 'ккал',
          min: 'мин',
          bpm: 'соқ/мин',
        },
        timeAgo: {
          justNow: 'дәл қазір',
          minutesAgo: '{count} мин бұрын',
          hoursAgo: '{count} сағ бұрын',
          longAgo: 'ұзақ уақыт бұрын',
        },
        errors: {
          platformNotAvailable: '{platform} осы платформада қолжетімсіз',
          failedToGetData: '{platform} деректерін алу мүмкін болмады',
        },
      },
      calendar: {
        days: ['Дү', 'Сй', 'Ср', 'Бе', 'Жм', 'Сб', 'Же'],
        daysFromSunday: ['Же', 'Дү', 'Сй', 'Ср', 'Бе', 'Жм', 'Сб'],
      },
      daysShort: 'күн',
      waterModal: {
        title: '💧 Су',
        instruction: 'Деңгейді өзгерту үшін резервуар бойымен жоғары/төмен жүргізіңіз',
        current: 'ҚАЗІРГІ',
        goal: 'МАҚСАТ',
        save: 'Сақтау',
      },
      sleepStressModal: {
        title: 'Ұйқы және стресс',
        sleepTitle: 'Неше сағат ұйықтадыңыз?',
        stressTitle: 'Стресс деңгейі?',
        save: 'Сақтау',
        hours: 'сағ',
        outOf10: '10-нан',
        options: {
          sleep: {
            terrible: 'Қорқынышты',
            bad: 'Жаман',
            average: 'Орташа',
            good: 'Жақсы',
            excellent: 'Тамаша',
            perfect: 'Мінсіз',
          },
          stress: {
            calm: 'Тыныш',
            relaxed: 'Босаңсыған',
            normal: 'Қалыпты',
            tense: 'Керілген',
            stress: 'Стресс',
            panic: 'Паника',
          },
        },
      },
      caloriesChart: {
        average: 'Орташа',
        kcal: 'Ккал',
        months: ['Қаңтар', 'Ақпан', 'Наурыз', 'Сәуір', 'Мамыр', 'Маусым', 'Шілде', 'Тамыз', 'Қыркүйек', 'Қазан', 'Қараша', 'Желтоқсан'],
      },
      wellnessStats: 'Жағдай',
      noWellnessData: 'Таңдалған кезең үшін деректер жоқ',
      trackWaterSleepStress: 'Күн сайын су, ұйқы және стрессті бақылаңыз',
      streak: {
        title: 'Стрикт',
        start: 'Стриктті бастаңыз',
        day: 'күн',
        dayPlural: 'күн',
        daysPlural: 'күн',
        info: {
          title: 'Стрикт қалай жұмыс істейді?',
          rulesTitle: 'Ережелер:',
          button: 'Түсіндім',
          note: 'Стрикт 10 минут сайын автоматты түрде жаңартылады. Кешегі күнге арналған жоспардың орындалуы тексеріледі.',
          muscleGain: {
            description: 'Салмақ арттыру үшін стрикт орындалған деп саналады, егер сіз күнделікті нормадан 250 ккал-дан төмен емес калориялық жоспарды орындасаңыз.',
            rule1: 'Калориялық жоспарды орындаңыз',
            rule2: 'Нормадан 250 ккал-дан төмен емес',
            rule3: '1 күн = 1 балл',
          },
          weightLoss: {
            description: 'Салмақ азайту үшін стрикт орындалған деп саналады, егер сіз күнделікті нормадан 250 ккал-дан аспасаңыз. Сонымен қатар, сіз күніне кем дегенде 3 рет тағам сканерлегеніңіз маңызды.',
            rule1: 'Жоспарды 250 ккал-дан аспаңыз',
            rule2: 'Күніне кем дегенде 3 рет тағам сканерлеңіз',
            rule3: '1 күн = 1 балл',
          },
          default: {
            description: 'Стрикт сіздің күнделікті калориялық жоспарыңыздың орындалуын бақылайды.',
            rule1: 'Калориялық жоспарды орындаңыз',
            rule2: '1 күн = 1 балл',
          },
        },
      },
    },
    missedPlan: {
      title: 'Жоспар орындалмады',
      subtitle: 'Сіз келесі күнге арналған жоспарды орындамадыңыз:',
      message: 'Алаңдамаңыз! Мақсатыңызға жалғастырыңыз. Әр күн - жаңа мүмкіндік.',
      button: 'Түсіндім',
    },
    recipes: {
      title: 'Сіздің өнімдеріңізден рецепттер',
      subtitle: 'Өнімдердің фотосын түсіріңіз немесе фото жүктеңіз — біз мақсатыңызға және тағамдануға мінсіз сәйкес келетін рецепттерді ұсынамыз.',
      photo: 'Фото',
      gallery: 'Галерея',
      manual: 'Қолмен',
      manualPlaceholder: 'Мысалы: тауық кеудесі, қызанақ, пияз, зәйтүн майы, сарымсақ',
      forYourGoals: 'Мақсаттарыңызға',
      goal: 'Мақсат',
      dietType: 'Тағамдану түрі',
      mealType: 'Тағам',
      comment: 'Пікір (міндетті емес)',
      commentPlaceholder: 'Мысалы: сүт өнімдерісіз жеңіл нәрсе қалаймын',
      additionalIngredients: 'Қосымша ингредиенттер',
      findRecipes: 'Рецепттерді табу',
      loading: 'Рецепттерді табуда...',
      loadingSubtext: 'Сіздің өнімдеріңізді талдауда',
      goals: {
        fatLoss: 'Майды жою',
        muscleGain: 'Бұлшықет қосу',
        maintenance: 'Қолдау',
      },
      diets: {
        omnivore: 'Барлық нәрсені жеуші',
        vegetarian: 'Вегетариандық',
        vegan: 'Веган',
        keto: 'Кето',
        pescatarian: 'Пескатариандық',
      },
      ingredients: {
        meat: 'ет',
        potato: 'картоп',
        onion: 'пияз',
        flour: 'ұн',
        carrot: 'сәбіз',
      },
      errors: {
        permission: 'Рұқсат қажет',
        permissionDesc: 'Камера/галереяға қол жеткізуге рұқсат беріңіз',
        imageError: 'Қате',
        imageErrorDesc: 'Кескінді жүктеу мүмкін болмады',
        loginRequired: 'Қате',
        loginRequiredDesc: 'Жүйеге кіру қажет',
        addData: 'Деректерді қосыңыз',
        addDataDesc: 'Өнімдердің фотосын қосыңыз немесе оларды мәтінмен сипаттаңыз',
        findError: 'Қате',
        findErrorDesc: 'Рецепттерді табу мүмкін болмады. Басқа фотоны көріңіз.',
        findErrorRetry: 'Қате',
        findErrorRetryDesc: 'Рецепттерді табу мүмкін болмады. Қайталап көріңіз.',
      },
    },
    recipesList: {
      title: 'Сәйкес рецепттер',
      found: 'Табылды {count} {plural}',
      recipe: 'рецепт',
      recipes2: 'рецепт',
      recipes5: 'рецепт',
      detectedIngredients: 'Табылған ингредиенттер',
      notFound: 'Рецепттер табылмады',
      notFoundDesc: 'Өкінішке орай, сіздің өнімдеріңізге негізделген рецепттерді табу мүмкін болмады. Басқа фотоны көріңіз немесе іздеу параметрлерін өзгертіңіз.',
      back: 'Артқа оралу',
      nutrition: 'Тағамдық құндылық',
      ingredients: 'Ингредиенттер',
      instructions: 'Нұсқаулар',
      loading: 'Рецепттерді табуда...',
      loadingSubtext: 'Сіздің өнімдеріңізді талдауда',
    },
    privacy: {
      consentTitle: 'Құпиялылық\nбәрінен жоғары',
      consentText: 'Мен жеке деректерді өңдеуге келісемін және қабылдаймын ',
      privacyPolicy: 'Құпиялылық саясаты',
      and: ' және ',
      termsOfUse: 'Пайдаланушы келісімі',
      dot: '.',
      nextButton: 'Әрі қарай',
      saving: 'Сақталуда...',
      error: 'Қате',
      errorMessage: 'Келісімді сақтау мүмкін болмады. Қайталап көріңіз.',
      backButton: 'Артқа',
      privacyPolicyTitle: 'Құпиялылық саясаты',
      termsTitle: 'Пайдаланушы келісімі',
      privacyPolicyText: `# Құпиялылық саясаты

1. Жалпы ережелер
Осы Құпиялылық саясаты біз қандай деректерді жинайтынымызды, фитнес қолданбасы пайдаланушыларының жеке деректерін қалай пайдаланатынымызды, сақтайтынымызды және қорғайтынымызды сипаттайды (бұдан әрі — «Қолданба»).

Қолданбаны пайдалану арқылы пайдаланушы осы Құпиялылық саясатымен танысқанын және келісетінін растайды.

2. Біз қандай деректерді жинаймыз
Біз келесі деректер санаттарын жинай аламыз:

2.1 Жеке деректер
- аты немесе бүркеншік аты
- профиль фотосы (пайдаланушы қосса)

2.2 Денсаулық және өмір салты туралы деректер
- бой, салмақ
- мақсаттар (арықтау, масса жинау және т.б.)
- тағамдану туралы деректер (калориялар, БҚМ)
- су тұтыну туралы деректер
- жаттығу прогресі

2.3 Пайдаланушы ұсынған мазмұн
- тағамның фотолары (калорияларды талдау үшін)
- тағамның мәтіндік сипаттамалары (БҚМ есептеу үшін)
- сауалнамаларға жауаптар

2.4 Әлеуметтік деректер
- достар тізімі
- достармен бөлісетін прогресс туралы деректер

2.5 Техникалық деректер
- құрылғы түрі және ОЖ
- қолданба тілі
- қолданбаны пайдалану туралы жеке емес деректер (аналитика)

3. Біз деректерді қалай пайдаланамыз
Деректер мыналар үшін пайдаланылады:
- калориялар мен БҚМ есептеу
- жеке жаттығуларды қалыптастыру
- тағамдану, су және белсенділік прогресін көрсету
- әлеуметтік функциялардың жұмысы (достар, ортақ прогресс)
- қолданба сапасын жақсарту

4. Деректерді үшінші тараптарға беру
Біз пайдаланушылардың жеке деректерін сатпаймыз.

Деректер мыналарға берілуі мүмкін:
- аналитика қызметтеріне (жеке емес түрде)
- бұлттық деректерді сақтау қызметтеріне

Деректерді беру тек Қолданбаның жұмысы үшін қажетті көлемде жүзеге асырылады.

5. Тағамның фотолары және талдау
Тағамның фотолары тек мыналар үшін пайдаланылады:
- калориялылық пен БҚМ талдау және есептеу

Біз фотоларды жарнамалық мақсатта пайдаланбаймыз және пайдаланушының келісімінсіз жариялмаймыз.

6. Әлеуметтік функциялар
Пайдаланушы өзі анықтайды:
- кімді достарға қосу керек
- қандай прогресс достарға қолжетімді болады

Прогресс туралы ақпарат тек сіз қол жеткізу берген пайдаланушыларға көрінеді.

7. Деректерді сақтау және қорғау
Біз деректерді жоғалтудан, рұқсатсыз қол жеткізуден және ашудан қорғау үшін ақылға қонымды техникалық және ұйымдастырушылық шараларды қолданамыз.

8. Пайдаланушы құқықтары
Пайдаланушының құқығы бар:
- өз деректерін көру және өзгерту
- аккаунтын жою
- деректерді өңдеуге келісімді кері қайтарып алу

9. Саясат өзгерістері
Біз осы Саясатты жаңарта аламыз. Ағымдағы нұсқа әрқашан Қолданбада қолжетімді.`,
      termsText: `# Пайдаланушы келісімі

1. Жалпы шарттар
Осы Пайдаланушы келісімі фитнес қолданбасын пайдалануды реттейді.

Қолданбаны пайдалану арқылы пайдаланушы осы Келісім шарттарымен келіседі.

2. Қолданбаның мақсаты
Қолданба мыналарды ұсынады:
- калориялар мен БҚМ есептеу
- жаттығу бойынша ұсыныстар
- тағамдануды, суды және прогресті бақылау
- әлеуметтік функциялар

Қолданба медициналық қызмет емес.

3. Медициналық жауапкершіліктен бас тарту
Қолданбадағы ақпарат пен ұсыныстар:
- танысу сипатына ие
- медициналық кеңес емес

Пайдаланушы Қолданбаны өз тәуекелі бойынша пайдаланады.

Жаттығуларды бастамас бұрын маманмен кеңесу ұсынылады.

4. Пайдаланушы жауапкершілігі
Пайдаланушы міндеттенеді:
- дұрыс деректерді ұсыну
- Қолданбаны заңды түрде пайдалану
- басқа пайдаланушылардың құқықтарын бұзбау

5. Әлеуметтік функциялар
Пайдаланушы мыналар үшін жауапты:
- жариялайтын мазмұн
- басқа пайдаланушылармен қарым-қатынас

Тыйым салынған:
- қорлау
- спам
- функцияларды теріс пайдалану

6. Аккаунтты бұғаттау
Біз құқығымызды сақтаймыз:
- аккаунтты шектеу немесе бұғаттау
- мазмұнды жою
Келісім шарттарын бұзған жағдайда.

7. Зияткерлік меншік
Қолданбаның барлық материалдары (дизайн, мәтіндер, жаттығулар, алгоритмдер) біздің зияткерлік меншігіміз болып табылады.

Көшіру және тарату рұқсатсыз тыйым салынған.

8. Жауапкершілікті шектеу
Біз мыналар үшін жауапты емеспіз:
- калориялар мен БҚМ есептеулеріндегі қателер
- жарақаттар немесе денсаулыққа зиян
- Қолданбаны пайдалану кезінде туындаған шығындар

9. Шарттар өзгерістері
Біз осы Келісімді өзгерте аламыз. Пайдалануды жалғастыру жаңартылған шарттармен келісуді білдіреді.`,
    },
  },
};

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('ru');

  // Загружаем сохраненный язык при инициализации
  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const savedLanguage = await AsyncStorage.getItem('app_language');
        if (savedLanguage && (savedLanguage === 'ru' || savedLanguage === 'en' || savedLanguage === 'kz')) {
          setLanguageState(savedLanguage as Language);
        }
      } catch (error) {
        console.error('Error loading language:', error);
      }
    };
    loadLanguage();
  }, []);

  // Функция для установки языка
  const setLanguage = async (lang: Language) => {
    try {
      await AsyncStorage.setItem('app_language', lang);
      setLanguageState(lang);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  // Функция для получения перевода
  const t = (key: string): string | string[] => {
    const keys = key.split('.');
    let value: any = translations[language];
    
    if (!value) {
      console.warn(`Translation object missing for language: ${language}, key: ${key}`);
      return key;
    }
    
    for (const k of keys) {
      if (value && typeof value === 'object') {
        value = value[k];
      } else {
        value = undefined;
        break;
      }
    }
    
    // Если значение - массив, возвращаем его как есть
    if (Array.isArray(value)) {
      return value;
    }
    
    // Если значение не найдено, возвращаем ключ
    if (value === undefined || value === null) {
      console.warn(`Translation missing for key: ${key} (language: ${language})`);
      // Попробуем найти в русском языке как fallback
      if (language !== 'ru') {
        let fallbackValue: any = translations.ru;
        for (const k of keys) {
          if (fallbackValue && typeof fallbackValue === 'object') {
            fallbackValue = fallbackValue[k];
          } else {
            fallbackValue = undefined;
            break;
          }
        }
        if (fallbackValue !== undefined && fallbackValue !== null) {
          return String(fallbackValue);
        }
      }
      return key;
    }
    
    // Убеждаемся, что возвращаем строку
    return String(value);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

