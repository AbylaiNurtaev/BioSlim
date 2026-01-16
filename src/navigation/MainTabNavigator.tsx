import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View, TouchableOpacity, Dimensions, Text, Animated, Platform } from 'react-native';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { ScanLine } from 'lucide-react-native';
import { COLORS } from '../constants/colors';
import Svg, { Path } from 'react-native-svg';
import { useLanguage } from '../context/LanguageContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CENTER_BUTTON_SIZE = 64;
const CENTER_BUTTON_RADIUS = 32;

// Screens
import NotesScreen from '../screens/NotesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import NutritionScreen from '../screens/NutritionScreen';
import FoodScannerScreen from '../screens/FoodScannerScreen';
import { Trophy } from 'lucide-react-native';

const Tab = createBottomTabNavigator();

// Кастомный TabBar с вырезом в центре
const CustomTabBar = ({ state, descriptors, navigation }: BottomTabBarProps) => {
  const centerX = SCREEN_WIDTH / 2;
  const tabBarHeight = 55;
  const buttonRadius = CENTER_BUTTON_RADIUS;
  const buttonY = tabBarHeight - buttonRadius - 10; // Позиция кнопки относительно навбара
  const notchDepth = 25; // Глубина выреза
  const insets = useSafeAreaInsets();
  
  // Исправление для Android: отслеживаем инициализацию insets
  // Это предотвращает растягивание экрана на полную высоту при первом запуске
  // ВАЖНО: проверяем, что insets были обновлены хотя бы один раз
  const [isInsetsReady, setIsInsetsReady] = useState(Platform.OS !== 'android');
  const prevInsets = useRef({ top: 0, bottom: 0 });
  
  useEffect(() => {
    if (Platform.OS === 'android') {
      // Проверяем, что insets были обновлены (изменились с начальных значений)
      // Это означает, что SafeAreaProvider инициализировал insets
      const hasChanged = insets.top !== prevInsets.current.top || insets.bottom !== prevInsets.current.bottom;
      
      if (hasChanged) {
        prevInsets.current = { top: insets.top, bottom: insets.bottom };
        // Даем небольшую задержку, чтобы убедиться, что layout пересчитан
        const timer = setTimeout(() => {
          setIsInsetsReady(true);
        }, 50);
        return () => clearTimeout(timer);
      }
    }
  }, [insets.top, insets.bottom]);
  
  // Используем минимальное значение для Android, если insets еще не готовы
  // Стандартный отступ для Android навигационной панели обычно 24px
  const safeAreaBottom = Platform.OS === 'android' && !isInsetsReady 
    ? 24 
    : Math.max(insets.bottom, Platform.OS === 'android' ? 24 : 0);
  const navBarTopSpacing = 16;
  const totalTabBarHeight = tabBarHeight + safeAreaBottom;
  
  // Анимация для скрытия/показа навбара
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  
  // Определяем, находимся ли мы на экране камеры
  const currentRoute = state.routes[state.index];
  const isCameraScreen = currentRoute.name === 'ScanFood';
  
  useEffect(() => {
    if (isCameraScreen) {
      // Скрываем навбар при открытии камеры
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: tabBarHeight + 20,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Показываем навбар при выходе из камеры
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isCameraScreen]);
  
  // SVG path для навбара с волнистым вырезом для центральной кнопки
  // Создаем плавную кривую, которая опускается вниз в центре
  const leftStart = centerX - buttonRadius - 40;
  const rightEnd = centerX + buttonRadius + 40;
  const curveControl1 = centerX - buttonRadius - 20;
  const curveControl2 = centerX + buttonRadius + 20;
  
  const pathData = `
    M 0 ${tabBarHeight}
    L 0 0
    L ${leftStart} 0
    Q ${curveControl1} 0 ${centerX - buttonRadius - 5} ${notchDepth * 0.3}
    Q ${centerX - buttonRadius} ${notchDepth * 0.6} ${centerX - buttonRadius / 2} ${notchDepth}
    Q ${centerX} ${notchDepth + 8} ${centerX + buttonRadius / 2} ${notchDepth}
    Q ${centerX + buttonRadius} ${notchDepth * 0.6} ${centerX + buttonRadius + 5} ${notchDepth * 0.3}
    Q ${curveControl2} 0 ${rightEnd} 0
    L ${SCREEN_WIDTH} 0
    L ${SCREEN_WIDTH} ${tabBarHeight}
    L ${SCREEN_WIDTH} ${totalTabBarHeight}
    L 0 ${totalTabBarHeight}
    Z
  `;

  return (
    <Animated.View 
      style={[
        styles.tabBarWrapper,
        {
          height: totalTabBarHeight,
          transform: [{ translateY }],
          opacity,
        },
      ]}
    >
      {/* Фон с вырезом через SVG */}
      <Svg
        width={SCREEN_WIDTH}
        height={totalTabBarHeight}
        style={styles.tabBarSvg}
        pointerEvents="none"
      >
        <Path
          d={pathData}
          fill="#FFFFFF"
        />
      </Svg>
      
      {/* Кнопки табов */}
      <View
        style={[
          styles.tabBarContent,
          { paddingBottom: 0 + safeAreaBottom, paddingTop: navBarTopSpacing },
        ]}
      >
        {/* Левая группа: первые 2 иконки - 40% */}
        <View style={styles.leftGroup}>
          {state.routes.map((route, index) => {
            const centerIndex = state.routes.findIndex(r => r.name === 'ScanFood');
            if (index >= centerIndex) return null; // Пропускаем центральную и правые
            
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                onPress={onPress}
                style={styles.tabButton}
              >
                {options.tabBarIcon && options.tabBarIcon({ focused: isFocused, color: isFocused ? COLORS.primary : '#9CA3AF', size: 22 })}
                {options.tabBarLabel && typeof options.tabBarLabel === 'string' && (
                  <Text style={[styles.tabLabelText, { color: isFocused ? COLORS.primary : '#9CA3AF' }]}>
                    {options.tabBarLabel}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Центральная кнопка - 20% */}
        {state.routes.map((route) => {
          if (route.name !== 'ScanFood') return null;
          
          const { options } = descriptors[route.key];
          const isFocused = state.index === state.routes.findIndex(r => r.name === route.name);

          const onPress = () => {
            try {
              // Всегда навигируем на экран камеры, даже если он уже в фокусе
              // Это важно для Android, чтобы камера перезапускалась
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              // На Android всегда навигируем, чтобы гарантировать открытие камеры
              if (Platform.OS === 'android' || (!isFocused && !event.defaultPrevented)) {
                navigation.navigate(route.name);
              }
            } catch (error) {
              console.error('Error navigating to ScanFood:', error);
              // Fallback: пытаемся навигировать напрямую
              navigation.navigate(route.name);
            }
          };

          return (
            <View key={route.key} style={styles.centerButtonWrapper} pointerEvents="box-none">
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                onPress={onPress}
                style={[styles.centerButton, isFocused && styles.centerButtonActive]}
                activeOpacity={0.8}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <ScanLine 
                  color="#FFFFFF" 
                  size={28}
                  strokeWidth={2.5}
                />
              </TouchableOpacity>
            </View>
          );
        })}

        {/* Правая группа: последние 2 иконки - 40% */}
        <View style={styles.rightGroup}>
          {state.routes.map((route, index) => {
            const centerIndex = state.routes.findIndex(r => r.name === 'ScanFood');
            if (index <= centerIndex) return null; // Пропускаем левые и центральную
            
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <TouchableOpacity
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                onPress={onPress}
                style={styles.tabButton}
              >
                {options.tabBarIcon && options.tabBarIcon({ focused: isFocused, color: isFocused ? COLORS.primary : '#9CA3AF', size: 22 })}
                {options.tabBarLabel && typeof options.tabBarLabel === 'string' && (
                  <Text style={[styles.tabLabelText, { color: isFocused ? COLORS.primary : '#9CA3AF' }]}>
                    {options.tabBarLabel}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </Animated.View>
  );
};

const MainTabNavigator = () => {
  const { t } = useLanguage();
  
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarItemStyle: styles.tabBarItem,
      }}
    >
      <Tab.Screen
        name="Notes"
        component={NotesScreen}
        options={{
          tabBarLabel: t('tabs.notes'),
          tabBarIcon: ({ focused }) => (
            <Image
              source={
                focused
                  ? require('../../assets/navbar/notepad-text-bold.png')
                  : require('../../assets/navbar/notepad-text.png')
              }
              style={styles.tabIcon}
              resizeMode="contain"
            />
          ),
        }}
      />
      <Tab.Screen
        name="Nutrition"
        component={NutritionScreen}
        options={{
          tabBarLabel: t('tabs.nutrition'),
          tabBarIcon: ({ focused }) => (
            <Image
              source={
                focused
                  ? require('../../assets/navbar/beef-bold.png')
                  : require('../../assets/navbar/beef.png')
              }
              style={styles.tabIcon}
              resizeMode="contain"
            />
          ),
        }}
      />
      <Tab.Screen
        name="ScanFood"
        component={FoodScannerScreen}
        options={{
          tabBarLabel: '',
        }}
      />
      <Tab.Screen
        name="Leaders"
        component={LeaderboardScreen}
        options={{
          tabBarLabel: t('tabs.leaders'),
          tabBarIcon: ({ focused, color, size }) => (
            <Trophy 
              size={size || 22} 
              color={color || (focused ? COLORS.primary : '#9CA3AF')} 
              strokeWidth={focused ? 2.5 : 2}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: t('tabs.profile'),
          tabBarIcon: ({ focused }) => (
            <Image
              source={
                focused
                  ? require('../../assets/navbar/user-bold.png')
                  : require('../../assets/navbar/user.png')
              }
              style={styles.tabIcon}
              resizeMode="contain"
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: '#FFFFFF',
  },
  tabBarSvg: {
    position: 'absolute',
    bottom: 0,
    zIndex: 0,
  },
  tabBarContent: {
    flexDirection: 'row',
    height: 80,
    paddingBottom: 20,
    paddingHorizontal: 0,
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  leftGroup: {
    flexDirection: 'row',
    width: '40%',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  rightGroup: {
    flexDirection: 'row',
    width: '40%',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    minHeight: 60,
    flex: 1,
  },
  tabLabel: {
    marginTop: 4,
  },
  tabLabelText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    marginBottom: 8,
  },
  tabBarItem: {
    paddingTop: 8,
  },
  tabIcon: {
    width: 22,
    height: 22,
  },
  centerButtonWrapper: {
    width: '20%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    marginTop: -20,
    ...Platform.select({
      android: {
        elevation: 15,
      },
    }),
  },
  centerButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 15,
    ...Platform.select({
      android: {
        elevation: 15,
        overflow: 'visible', // Важно для Android, чтобы кнопка была кликабельна
      },
    }),
  },
  centerButtonActive: {
    backgroundColor: '#EB6C3E',
    transform: [{ scale: 1.05 }],
  },
});

export default MainTabNavigator;

