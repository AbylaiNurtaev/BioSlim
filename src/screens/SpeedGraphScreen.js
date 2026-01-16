import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polyline } from 'react-native-svg';
import { useOnboarding } from '../context/OnboardingContext';

const ORANGE = '#F97316';
const PINK = '#EC4899';

const SpeedGraphScreen = ({ navigation }) => {
  const { userData } = useOnboarding();
  const { width: screenWidth } = useWindowDimensions();

  const gender = userData.gender || 'мужской';
  const isMale = gender === 'мужской' || gender === 'male';
  const accent = isMale ? ORANGE : PINK;

  const progress = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;

  // 95% ширины экрана, без улёта вправо (центрируем и убираем лишние паддинги)
  const graphWidth = useMemo(() => Math.round(screenWidth * 0.95), [screenWidth]);
  const graphHeight = 140; // амплитуда побольше

  const AnimatedPolyline = useMemo(() => Animated.createAnimatedComponent(Polyline), []);

  // Рисуем линию "как график": strokeDashoffset уменьшается от большого значения к 0
  const dashOffset = useMemo(
    () =>
      progress.interpolate({
        inputRange: [0, 1],
        outputRange: [2200, 0],
      }),
    [progress]
  );

  // График "поднимается" снизу (без растягивания, только translateY)
  const graphTranslateY = useMemo(
    () =>
      progress.interpolate({
        inputRange: [0, 1],
        outputRange: [24, 0],
      }),
    [progress]
  );

  useEffect(() => {
    let timeoutId;
    let isMounted = true;

    Animated.sequence([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(progress, {
          toValue: 1,
          duration: 1900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 1100,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    timeoutId = setTimeout(() => {
      if (!isMounted) return;
      navigation.replace('Diet');
    }, 3600);

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [logoOpacity, navigation, progress, textOpacity]);

  // График строго растёт вверх (без провалов): y монотонно уменьшается
  const points = useMemo(() => {
    const marginX = 8;
    const marginY = 10;
    const w = Math.max(1, graphWidth - marginX * 2);
    const h = Math.max(1, graphHeight - marginY * 2);

    // (x, yNorm) где yNorm: 1 = низ, 0 = верх
    const pts = [
      { x: 0.00, y: 0.90 },
      { x: 0.10, y: 0.84 },
      { x: 0.22, y: 0.76 },
      { x: 0.34, y: 0.68 },
      { x: 0.46, y: 0.58 },
      { x: 0.58, y: 0.48 },
      { x: 0.70, y: 0.36 },
      { x: 0.82, y: 0.26 },
      { x: 0.92, y: 0.18 },
      { x: 1.00, y: 0.12 },
    ];

    return pts
      .map(p => {
        const x = Math.round(marginX + p.x * w);
        const y = Math.round(marginY + p.y * h);
        return `${x},${y}`;
      })
      .join(' ');
  }, [graphHeight, graphWidth]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.center}>
        <Animated.View style={{ opacity: logoOpacity }}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
        </Animated.View>

        <View style={styles.graphWrap}>
          {/* Только цветная линия: рисуется слева направо */}
          <Animated.View
            style={{
              width: graphWidth,
              height: graphHeight,
              transform: [{ translateY: graphTranslateY }],
            }}
          >
            <Svg width={graphWidth} height={graphHeight}>
              <AnimatedPolyline
                points={points}
                fill="none"
                stroke={accent}
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="2000"
                strokeDashoffset={dashOffset}
              />
            </Svg>
          </Animated.View>
        </View>

        <Animated.Text style={[styles.text, { opacity: textOpacity }]}>
          Вы обязательно достигнете своей цели{'\n'}с нашим приложением
        </Animated.Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  logo: { width: 96, height: 96, marginBottom: 18, borderRadius: 12 },
  graphWrap: {
    width: '95%',
    height: 140,
    marginBottom: 18,
    position: 'relative',
    alignItems: 'center',
  },
  text: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    lineHeight: 22,
    letterSpacing: -0.2,
    paddingHorizontal: 24,
  },
});

export default SpeedGraphScreen;


