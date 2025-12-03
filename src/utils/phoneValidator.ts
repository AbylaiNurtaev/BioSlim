export type PhoneCountry = 'ru' | 'kz' | 'en';

/**
 * Базовая валидация номера телефона (Россия/Казахстан, код +7)
 * Поддерживает форматы: +79991234567, 79991234567, 89991234567, +7 (999) 123-45-67
 */
export const validatePhone = (phone: string): boolean => {
  if (!phone) return false;
  
  // Удаляем все пробелы, скобки, дефисы и плюсы для проверки
  const cleaned = phone.replace(/[\s\-\(\)\+]/g, '');
  
  // Проверяем, что остались только цифры
  if (!/^\d+$/.test(cleaned)) return false;
  
  // Проверяем длину (должно быть 10-11 цифр после очистки)
  // Российские номера: 10 цифр (без кода страны) или 11 (с 8 или +7)
  const digitsOnly = cleaned.replace(/^8/, '7'); // Заменяем 8 на 7 в начале
  
  // Если начинается с 7, должно быть 11 цифр, иначе 10
  if (digitsOnly.startsWith('7')) {
    return digitsOnly.length === 11;
  }
  
  return digitsOnly.length === 10;
};

/**
 * Форматирует номер телефона для отправки на сервер
 * Приводит к формату +79991234567
 */
export const formatPhoneForAPI = (phone: string): string => {
  if (!phone) return '';
  
  // Удаляем все нецифровые символы кроме +
  let cleaned = phone.replace(/[^\d\+]/g, '');
  
  // Если начинается с 8, заменяем на +7
  if (cleaned.startsWith('8')) {
    cleaned = '+7' + cleaned.slice(1);
  }
  
  // Если не начинается с +, добавляем +7
  if (!cleaned.startsWith('+')) {
    cleaned = '+7' + cleaned;
  }
  
  // Убеждаемся, что после +7 идет 10 цифр
  if (cleaned.startsWith('+7') && cleaned.length === 12) {
    return cleaned;
  }
  
  return cleaned;
};

/**
 * Форматирует номер телефона с маской для отображения
 * Формат: +7 (999) 123-45-67
 */
export const formatPhoneWithMask = (phone: string): string => {
  if (!phone) return '';
  
  // Удаляем все нецифровые символы
  const cleaned = phone.replace(/\D/g, '');
  
  // Если начинается с 8, заменяем на 7
  let digits = cleaned.startsWith('8') ? '7' + cleaned.slice(1) : cleaned;
  
  // Если не начинается с 7, добавляем 7
  if (digits && !digits.startsWith('7')) {
    digits = '7' + digits;
  }
  
  // Ограничиваем до 11 цифр (7 + 10 цифр)
  digits = digits.slice(0, 11);
  
  // Форматируем с маской
  if (digits.length === 0) {
    return '';
  } else if (digits.length <= 1) {
    return `+${digits}`;
  } else if (digits.length <= 4) {
    return `+${digits.slice(0, 1)} (${digits.slice(1)}`;
  } else if (digits.length <= 7) {
    return `+${digits.slice(0, 1)} (${digits.slice(1, 4)}) ${digits.slice(4)}`;
  } else if (digits.length <= 9) {
    return `+${digits.slice(0, 1)} (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  } else {
    return `+${digits.slice(0, 1)} (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
  }
};

export const validatePhoneByCountry = (phone: string, country: PhoneCountry): boolean => {
  if (!phone) return false;

  // Общая очистка
  const cleaned = phone.replace(/[\s\-\(\)\+]/g, '');
  if (!/^\d+$/.test(cleaned)) return false;

  if (country === 'en') {
    // США/Канада: ожидаем 10 цифр локального номера
    const digits = cleaned.slice(0, 10);
    return digits.length === 10;
  }

  // Для ru/kz ожидаем 10 цифр локального номера (без кода страны)
  const digits = cleaned.slice(0, 10);
  return digits.length === 10;
};

/**
 * Формат для API по стране
 * ru/kz → форматируем как +7..., en → +1XXXXXXXXXX
 */
export const formatPhoneForAPIByCountry = (phone: string, country: PhoneCountry): string => {
  if (!phone) return '';

  // Для всех стран работаем с локальными 10 цифрами
  const cleaned = phone.replace(/\D/g, '').slice(0, 10);

  if (country === 'en') {
    // США/Канада: +1 + 10 цифр
    return cleaned ? `+1${cleaned}` : '';
  }

  // ru/kz: +7 + 10 цифр
  return cleaned ? `+7${cleaned}` : '';
};

export const formatPhoneWithMaskByCountry = (phone: string, country: PhoneCountry): string => {
  if (!phone) return '';

  if (country === 'en') {
    const cleaned = phone.replace(/\D/g, '');
    let digits = cleaned.slice(0, 10); // только локальные 10 цифр

    if (digits.length === 0) {
      return '';
    } else if (digits.length <= 3) {
      return `(${digits}`;
    } else if (digits.length <= 6) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
    } else {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    }
  }

  // ru/kz: локальные 10 цифр, маска (999) 123-45-67
  const cleaned = phone.replace(/\D/g, '');
  let digits = cleaned.slice(0, 10);

  if (digits.length === 0) {
    return '';
  } else if (digits.length <= 3) {
    return `(${digits}`;
  } else if (digits.length <= 6) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  } else if (digits.length <= 8) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  } else {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 8)}-${digits.slice(8, 10)}`;
  }
};

