import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useDynamicIsland } from '../hooks/useDynamicIsland';
import { useNavigation } from '@react-navigation/native';

/**
 * Пример использования Dynamic Island для быстрого сканирования еды
 */
export const DynamicIslandExample: React.FC = () => {
  const { isSupported, isActive, isLoading, start, stop, setupHandlers } = useDynamicIsland();
  const navigation = useNavigation();

  useEffect(() => {
    // Настраиваем обработчики для deep links
    const unsubscribe = setupHandlers(
      // При нажатии на кнопку "Камера" в Dynamic Island
      () => {
        console.log('Opening camera from Dynamic Island...');
        // @ts-ignore
        navigation.navigate('ScanFood', { openCamera: true });
      },
      // При нажатии на кнопку "Галерея" в Dynamic Island
      () => {
        console.log('Opening gallery from Dynamic Island...');
        // @ts-ignore
        navigation.navigate('ScanFood', { openGallery: true });
      }
    );

    // Автоматически запускаем Dynamic Island при монтировании (если поддерживается)
    if (isSupported && !isActive) {
      start();
    }

    return () => {
      // Отписываемся при размонтировании
      unsubscribe();
      // Останавливаем Dynamic Island при выходе
      if (isActive) {
        stop();
      }
    };
  }, [isSupported]);

  const handleStart = async () => {
    const success = await start();
    if (success) {
      Alert.alert('Успех', 'Dynamic Island активирован! Теперь вы можете быстро сканировать еду.');
    } else {
      Alert.alert('Ошибка', 'Не удалось активировать Dynamic Island');
    }
  };

  const handleStop = async () => {
    const success = await stop();
    if (success) {
      Alert.alert('Успех', 'Dynamic Island деактивирован');
    } else {
      Alert.alert('Ошибка', 'Не удалось деактивировать Dynamic Island');
    }
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Загрузка...</Text>
      </View>
    );
  }

  if (!isSupported) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>
          Dynamic Island недоступен на этом устройстве
        </Text>
        <Text style={styles.subText}>
          Требуется iPhone 14 Pro или новее с iOS 16.2+
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🏝️ Dynamic Island</Text>
        <Text style={styles.subtitle}>
          Быстрое сканирование еды прямо из Dynamic Island
        </Text>
      </View>

      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>Статус:</Text>
        <View style={[styles.statusIndicator, isActive && styles.statusActive]}>
          <Text style={styles.statusText}>
            {isActive ? '✓ Активен' : '○ Неактивен'}
          </Text>
        </View>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>📱 Как использовать:</Text>
        <Text style={styles.infoText}>
          1. Нажмите "Активировать" ниже{'\n'}
          2. Посмотрите на Dynamic Island (вверху экрана){'\n'}
          3. Нажмите на иконку камеры для быстрого доступа{'\n'}
          4. Выберите камеру или галерею для сканирования
        </Text>
      </View>

      <View style={styles.buttonsContainer}>
        {!isActive ? (
          <TouchableOpacity
            style={[styles.button, styles.buttonPrimary]}
            onPress={handleStart}
          >
            <Text style={styles.buttonText}>🚀 Активировать</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.button, styles.buttonSecondary]}
            onPress={handleStop}
          >
            <Text style={styles.buttonTextSecondary}>⏸️ Деактивировать</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.featuresList}>
        <Text style={styles.featuresTitle}>✨ Возможности:</Text>
        <Text style={styles.featureItem}>• Постоянный доступ к камере</Text>
        <Text style={styles.featureItem}>• Быстрое сканирование еды</Text>
        <Text style={styles.featureItem}>• Работает в любом приложении</Text>
        <Text style={styles.featureItem}>• Минимальное использование батареи</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  header: {
    marginBottom: 30,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  statusLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginRight: 10,
  },
  statusIndicator: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
  },
  statusActive: {
    backgroundColor: '#4CAF50',
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  infoBox: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 15,
    color: '#666',
    lineHeight: 24,
  },
  buttonsContainer: {
    marginBottom: 30,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonPrimary: {
    backgroundColor: '#EB6C3E',
  },
  buttonSecondary: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#EB6C3E',
  },
  buttonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  buttonTextSecondary: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#EB6C3E',
  },
  featuresList: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  featuresTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  featureItem: {
    fontSize: 15,
    color: '#666',
    marginBottom: 8,
    lineHeight: 22,
  },
  loadingText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
  },
  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#e74c3c',
    textAlign: 'center',
    marginBottom: 10,
  },
  subText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
});

export default DynamicIslandExample;

