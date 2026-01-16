import { useState, useEffect, useCallback, useRef } from 'react';
import { View } from 'react-native';
import { useOnboarding } from '../context/OnboardingContext';
import { apiService } from '../services/api';
import { HintConfig } from '../components/HintOverlay';
import AsyncStorage from '@react-native-async-storage/async-storage';

const HINTS_STORAGE_KEY = 'hints_completed';
const HINTS_ENABLED_KEY = 'hints_enabled';

export interface UseHintsReturn {
  hintsEnabled: boolean;
  currentHint: HintConfig | null;
  currentHintIndex: number;
  totalHints: number;
  showHint: boolean;
  startHints: (hints: HintConfig[]) => void;
  nextHint: () => void;
  skipHints: () => void;
  closeHint: () => void;
  updateHintsEnabled: (enabled: boolean) => Promise<void>;
  markHintAsCompleted: (hintId: string) => Promise<void>;
  isHintCompleted: (hintId: string) => boolean;
}

export const useHints = (): UseHintsReturn => {
  const { authToken, userProfile, loadUserProfile } = useOnboarding();
  const [hintsEnabled, setHintsEnabled] = useState<boolean>(true);
  const [hints, setHints] = useState<HintConfig[]>([]);
  const [currentHintIndex, setCurrentHintIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [completedHints, setCompletedHints] = useState<Set<string>>(new Set());
  const targetRefs = useRef<Map<string, React.RefObject<View>>>(new Map());

  // Загружаем настройки подсказок
  useEffect(() => {
    const loadHintsSettings = async () => {
      // Сначала проверяем профиль пользователя
      if (userProfile && userProfile.hintsEnabled !== undefined) {
        setHintsEnabled(userProfile.hintsEnabled);
        await AsyncStorage.setItem(HINTS_ENABLED_KEY, JSON.stringify(userProfile.hintsEnabled));
      } else {
        // Если в профиле нет, проверяем локальное хранилище
        const stored = await AsyncStorage.getItem(HINTS_ENABLED_KEY);
        if (stored !== null) {
          setHintsEnabled(JSON.parse(stored));
        }
      }

      // Загружаем завершенные подсказки
      const storedCompleted = await AsyncStorage.getItem(HINTS_STORAGE_KEY);
      if (storedCompleted) {
        try {
          const completed = JSON.parse(storedCompleted) as string[];
          setCompletedHints(new Set(completed));
        } catch (error) {
          console.error('Error loading completed hints:', error);
        }
      }
    };

    loadHintsSettings();
  }, [userProfile]);

  // Обновляем настройки подсказок на сервере
  const updateHintsEnabled = useCallback(
    async (enabled: boolean) => {
      if (!authToken) {
        console.warn('No auth token available for updating hints');
        return;
      }

      try {
        setHintsEnabled(enabled);
        await AsyncStorage.setItem(HINTS_ENABLED_KEY, JSON.stringify(enabled));

        const response = await apiService.updateHintsEnabled(authToken, enabled);
        if (response.success && response.data?.user) {
          // Обновляем профиль в контексте
          await loadUserProfile();
        } else {
          console.error('Failed to update hints setting:', response.error);
        }
      } catch (error) {
        console.error('Error updating hints setting:', error);
        // Откатываем изменение в случае ошибки
        setHintsEnabled(!enabled);
      }
    },
    [authToken, loadUserProfile]
  );

  // Отмечаем подсказку как завершенную
  const markHintAsCompleted = useCallback(async (hintId: string) => {
    const newCompleted = new Set(completedHints);
    newCompleted.add(hintId);
    setCompletedHints(newCompleted);
    await AsyncStorage.setItem(HINTS_STORAGE_KEY, JSON.stringify(Array.from(newCompleted)));
  }, [completedHints]);

  // Проверяем, завершена ли подсказка
  const isHintCompleted = useCallback(
    (hintId: string) => {
      return completedHints.has(hintId);
    },
    [completedHints]
  );

  // Начинаем показ подсказок
  const startHints = useCallback(
    (hintsToShow: HintConfig[]) => {
      if (!hintsEnabled) {
        return;
      }

      // Фильтруем уже завершенные подсказки
      const filteredHints = hintsToShow.filter((hint) => !isHintCompleted(hint.id));

      if (filteredHints.length === 0) {
        return;
      }

      // Создаем refs для каждого элемента, если их нет
      filteredHints.forEach((hint) => {
        if (!targetRefs.current.has(hint.id)) {
          targetRefs.current.set(hint.id, { current: null } as React.RefObject<View>);
        }
        if (!hint.targetRef) {
          hint.targetRef = targetRefs.current.get(hint.id);
        }
      });

      setHints(filteredHints);
      setCurrentHintIndex(0);
      setShowHint(true);
    },
    [hintsEnabled, isHintCompleted]
  );

  // Переход к следующей подсказке
  const nextHint = useCallback(async () => {
    if (hints.length === 0) {
      return;
    }

    const currentHint = hints[currentHintIndex];
    if (currentHint) {
      await markHintAsCompleted(currentHint.id);
    }

    if (currentHintIndex < hints.length - 1) {
      setCurrentHintIndex(currentHintIndex + 1);
    } else {
      // Все подсказки показаны
      setShowHint(false);
      setHints([]);
      setCurrentHintIndex(0);
    }
  }, [hints, currentHintIndex, markHintAsCompleted]);

  // Пропуск всех подсказок
  const skipHints = useCallback(async () => {
    // Отмечаем все подсказки как завершенные
    const promises = hints.map((hint) => markHintAsCompleted(hint.id));
    await Promise.all(promises);

    setShowHint(false);
    setHints([]);
    setCurrentHintIndex(0);
  }, [hints, markHintAsCompleted]);

  // Закрытие текущей подсказки
  const closeHint = useCallback(async () => {
    if (hints.length > 0 && hints[currentHintIndex]) {
      await markHintAsCompleted(hints[currentHintIndex].id);
    }
    setShowHint(false);
    setHints([]);
    setCurrentHintIndex(0);
  }, [hints, currentHintIndex, markHintAsCompleted]);

  const currentHint = hints.length > 0 && currentHintIndex < hints.length ? hints[currentHintIndex] : null;

  return {
    hintsEnabled,
    currentHint,
    currentHintIndex,
    totalHints: hints.length,
    showHint,
    startHints,
    nextHint,
    skipHints,
    closeHint,
    updateHintsEnabled,
    markHintAsCompleted,
    isHintCompleted,
  };
};
