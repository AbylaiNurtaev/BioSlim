/**
 * Форматирует текст: первая буква заглавная, остальные маленькие
 * @param text - текст для форматирования
 * @returns отформатированный текст
 */
export const capitalizeFirst = (text: string | null | undefined): string => {
  if (!text) return '';
  if (text.length === 0) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

/**
 * Проверяет, нужно ли показывать инвентарь
 * @param equipment - название инвентаря
 * @returns true если нужно показывать, false если нет
 */
export const shouldShowEquipment = (equipment: string | null | undefined): boolean => {
  if (!equipment) return false;
  const normalized = equipment.toLowerCase().trim();
  return normalized !== 'none' && normalized !== '';
};

