export interface WorkoutExercise {
  id: string;
  name: string;
  description: string;
  sets: number;
  reps: string;
  rest: string;
  tempo?: string;
  equipment?: string;
  tips?: string[];
  video?: string; // URL видео упражнения
  exerciseId?: number; // Оригинальный числовой ID из API (для сохранения результатов)
}

export interface WorkoutDay {
  id: string;
  day: string;
  label: string;
  focus: string;
  duration: string;
  intensity: 'низкая' | 'средняя' | 'высокая';
  calories: number;
  completed?: boolean;
  isRest?: boolean;
  exercises: WorkoutExercise[];
}

export const WEEKLY_WORKOUT_PLAN: WorkoutDay[] = [
  {
    id: 'mon',
    day: 'Понедельник',
    label: 'Грудь + Трицепс',
    focus: 'Силовая выносливость',
    duration: '55 мин',
    intensity: 'средняя',
    calories: 480,
    exercises: [
      {
        id: 'bench-press',
        name: 'Жим штанги лёжа',
        description: 'Базовое упражнение на грудные мышцы и трицепсы.',
        sets: 4,
        reps: '8-10',
        rest: '90 сек',
        tempo: '2-1-2',
        equipment: 'Штанга, скамья',
        tips: ['Держите лопатки сведёнными', 'Контролируйте траекторию'],
      },
      {
        id: 'incline-db',
        name: 'Жим гантелей на наклонной скамье',
        description: 'Смещаем нагрузку на верх груди и переднюю дельту.',
        sets: 3,
        reps: '10-12',
        rest: '75 сек',
        equipment: 'Гантели',
      },
      {
        id: 'cable-fly',
        name: 'Сведение в кроссовере',
        description: 'Изолированное упражнение на грудные с растяжением.',
        sets: 3,
        reps: '12-15',
        rest: '60 сек',
        equipment: 'Кроссовер',
      },
      {
        id: 'rope-pushdown',
        name: 'Французский жим на блоке',
        description: 'Заканчиваем трицепсы на блоке с акцентом на растяжение.',
        sets: 3,
        reps: '12-15',
        rest: '60 сек',
        equipment: 'Канатный блок',
      },
    ],
  },
  {
    id: 'wed',
    day: 'Среда',
    label: 'Ноги + Ягодицы',
    focus: 'Силовая выносливость',
    duration: '60 мин',
    intensity: 'высокая',
    calories: 520,
    exercises: [
      {
        id: 'squat',
        name: 'Приседания со штангой',
        description: 'Главное базовое упражнение на ноги.',
        sets: 4,
        reps: '6-8',
        rest: '120 сек',
        equipment: 'Штанга',
      },
      {
        id: 'romanian-deadlift',
        name: 'Румынская тяга',
        description: 'Проработка задней поверхности бедра и ягодиц.',
        sets: 3,
        reps: '8-10',
        rest: '90 сек',
        equipment: 'Штанга',
      },
      {
        id: 'split-squat',
        name: 'Болгарские выпады',
        description: 'Односторонняя работа и баланс.',
        sets: 3,
        reps: '10-12/нога',
        rest: '60 сек',
        equipment: 'Гантели',
      },
      {
        id: 'leg-press',
        name: 'Жим ногами',
        description: 'Завершаем тренировку объёмом.',
        sets: 3,
        reps: '12-15',
        rest: '60 сек',
        equipment: 'Тренажёр',
      },
    ],
  },
  {
    id: 'fri',
    day: 'Пятница',
    label: 'Спина + Бицепс',
    focus: 'Основа + тянущие движения',
    duration: '50 мин',
    intensity: 'средняя',
    calories: 430,
    exercises: [
      {
        id: 'pull-ups',
        name: 'Подтягивания',
        description: 'Широчайшие и бицепс, можно использовать ассист.',
        sets: 4,
        reps: 'макс',
        rest: '90 сек',
        equipment: 'Турник',
      },
      {
        id: 'seated-row',
        name: 'Тяга сидя в блоке',
        description: 'Фокус на середине спины.',
        sets: 3,
        reps: '10-12',
        rest: '75 сек',
        equipment: 'Тренажёр',
      },
      {
        id: 'lat-pulldown',
        name: 'Тяга сверху широким хватом',
        description: 'Раскрываем широчайшие, контролируем спину.',
        sets: 3,
        reps: '12',
        rest: '75 сек',
        equipment: 'Блочный тренажёр',
      },
      {
        id: 'db-curl',
        name: 'Сгибания гантелей стоя',
        description: 'Бицепс, контролируйте движение.',
        sets: 3,
        reps: '12-15',
        rest: '60 сек',
        equipment: 'Гантели',
      },
    ],
  },
  {
    id: 'sat',
    day: 'Суббота',
    label: 'Функциональное кардио',
    focus: 'Выносливость',
    duration: '35 мин',
    intensity: 'высокая',
    calories: 380,
    exercises: [
      {
        id: 'rower',
        name: 'Гребля',
        description: '3 подхода по 5 минут в темпе 70-80%.',
        sets: 3,
        reps: '5 мин',
        rest: '90 сек',
        equipment: 'Гребной тренажёр',
      },
      {
        id: 'battle-rope',
        name: 'Баттл-роуп интервалы',
        description: '10 раундов по 30 сек работы / 20 сек отдыха.',
        sets: 10,
        reps: '30 сек',
        rest: '20 сек',
        equipment: 'Канаты',
      },
      {
        id: 'core-circuit',
        name: 'Круг на корпус',
        description: 'Планка, велотренажёр для пресса и V-up.',
        sets: 3,
        reps: 'по 12',
        rest: '60 сек',
      },
    ],
  },
  {
    id: 'sun',
    day: 'Воскресенье',
    label: 'Отдых и восстановление',
    focus: 'Мобилизация',
    duration: '20 мин',
    intensity: 'низкая',
    calories: 120,
    isRest: true,
    exercises: [
      {
        id: 'mobility',
        name: 'Комплекс на мобилизацию',
        description: 'Лёгкая растяжка всего тела и дыхание.',
        sets: 1,
        reps: '10-15 мин',
        rest: '—',
      },
    ],
  },
];

