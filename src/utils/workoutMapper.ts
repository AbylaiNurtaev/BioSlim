import { WorkoutGenerateRequest } from '../services/api';

/**
 * Маппинг уровня опыта (1-5) в формат API
 */
export const mapExperienceLevel = (level: number | string): 'beginner' | 'intermediate' | 'advanced' => {
  const numLevel = typeof level === 'string' ? parseInt(level, 10) : level;
  
  if (numLevel <= 2) return 'beginner';
  if (numLevel <= 3) return 'intermediate';
  return 'advanced';
};

/**
 * Маппинг цели из профиля в формат API
 */
export const mapGoal = (goal: string): 'muscle_gain' | 'weight_loss' | 'maintenance' => {
  if (!goal) return 'maintenance';
  
  const goalLower = goal.toLowerCase();
  if (goalLower.includes('набор') || goalLower.includes('масс')) return 'muscle_gain';
  if (goalLower.includes('похуд') || goalLower.includes('сниж')) return 'weight_loss';
  return 'maintenance';
};

/**
 * Маппинг пола в формат API
 */
export const mapGender = (gender: string): 'male' | 'female' => {
  if (!gender) return 'male';
  
  const genderLower = gender.toLowerCase();
  if (genderLower.includes('жен') || genderLower === 'female') return 'female';
  return 'male';
};

/**
 * Маппинг локации тренировки
 * Сервер принимает только 'gym' или 'home', поэтому 'outdoor' преобразуем в 'home'
 */
export const mapLocation = (location: string | null): 'home' | 'gym' => {
  if (!location) return 'gym';
  
  const locationLower = location.toLowerCase();
  if (locationLower === 'home' || locationLower === 'дома') return 'home';
  // Преобразуем 'outdoor' в 'home', так как сервер не поддерживает 'outdoor'
  if (locationLower === 'outdoor' || locationLower === 'улиц' || locationLower === 'на улице') return 'home';
  return 'gym';
};

/**
 * Маппинг оборудования в формат API
 */
export const mapEquipment = (equipment: string[]): string[] => {
  if (!equipment || equipment.length === 0) return [];
  
  // Маппинг русских названий в английские
  const equipmentMap: Record<string, string> = {
    'dumbbells': 'dumbbells',
    'гантели': 'dumbbells',
    'barbell': 'barbell',
    'штанга': 'barbell',
    'kettlebells': 'kettlebells',
    'гири': 'kettlebells',
    'resistance_bands': 'resistance_bands',
    'эспандеры': 'resistance_bands',
    'резинки спортивные': 'resistance_bands',
    'pull_up_bar': 'pull_up_bar',
    'турник': 'pull_up_bar',
    'chair': 'chair',
    'стул': 'chair',
    'sofa': 'sofa',
    'диван': 'sofa',
    'bag': 'bag',
    'сумка': 'bag',
    'towel': 'towel',
    'полотенце': 'towel',
    'yoga_mat': 'yoga_mat',
    'коврик': 'yoga_mat',
    'jump_rope': 'jump_rope',
    'скакалка': 'jump_rope',
    'roller': 'roller',
    'ролик': 'roller',
    'wheel_roller': 'wheel_roller',
    'колесо': 'wheel_roller',
    'bottle': 'bottle',
    'бутылка': 'bottle',
  };
  
  return equipment
    .map(eq => {
      const eqLower = eq.toLowerCase();
      return equipmentMap[eqLower] || eqLower;
    })
    .filter(eq => eq !== 'none');
};

/**
 * Маппинг группы мышц в формат API
 */
export const mapMuscleFocus = (muscleGroups: string[]): string[] => {
  if (!muscleGroups || muscleGroups.length === 0) return ['full_body'];
  
  // Маппинг русских названий в английские
  const muscleMap: Record<string, string> = {
    'chest': 'chest',
    'грудь': 'chest',
    'back': 'back',
    'спина': 'back',
    'legs': 'legs',
    'ноги': 'legs',
    'shoulders': 'shoulders',
    'плечи': 'shoulders',
    'arms': 'arms',
    'руки': 'arms',
    'abs': 'abs',
    'пресс': 'abs',
    'glutes': 'glutes',
    'ягодицы': 'glutes',
  };
  
  // Маппим все выбранные группы мышц
  return muscleGroups
    .map(group => {
      const groupLower = group.toLowerCase();
      return muscleMap[groupLower] || groupLower;
    })
    .filter((group, index, arr) => arr.indexOf(group) === index); // Убираем дубликаты
};

/**
 * Создание запроса для генерации тренировки из данных опроса
 */
export const createWorkoutRequest = (
  surveyData: {
    workoutLocation?: string | null;
    experienceLevel?: number | string | null;
    muscleGroups?: string[];
    equipment?: string[];
    workoutFrequency?: number;
  },
  userProfile: {
    gender?: string;
    goal?: string;
  } | null
): WorkoutGenerateRequest => {
  const gender = mapGender(userProfile?.gender || 'мужской');
  const level = mapExperienceLevel(surveyData.experienceLevel || 3);
  const goal = mapGoal(userProfile?.goal || '');
  const muscleFocus = mapMuscleFocus(surveyData.muscleGroups || []);
  const location = mapLocation(surveyData.workoutLocation);
  const availableEquipment = mapEquipment(surveyData.equipment || []);
  const workoutFrequency = surveyData.workoutFrequency || 3; // По умолчанию 3 раза в неделю
  
  // Если для зала, добавляем базовое оборудование
  if (location === 'gym' && availableEquipment.length === 0) {
    availableEquipment.push('dumbbells', 'barbell');
  }
  
  return {
    gender,
    level,
    goal,
    muscleFocus,
    location,
    availableEquipment,
    exercisesCount: 6, // По умолчанию
    workoutFrequency,
  };
};

