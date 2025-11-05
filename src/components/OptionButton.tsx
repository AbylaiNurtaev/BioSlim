import React from 'react';
import { Pressable, View, Text, StyleSheet, Platform, Image, ImageSourcePropType } from 'react-native';
import { COLORS } from '../constants/colors';

const CARD_W = 344;
const CARD_H = 144;
const RADIUS = 32;

interface OptionButtonProps {
  title: string;
  selected?: boolean;
  onPress: () => void;
  background?: ImageSourcePropType | React.ComponentType<any>;
  icon?: string;
}

export default function OptionButton({ title, selected, onPress, background, icon }: OptionButtonProps) {
  // Определяем, это изображение (number/object) или SVG компонент (function)
  const isImageSource = typeof background === 'number' || (typeof background === 'object' && background !== null && !React.isValidElement(background));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [
        styles.card,
        selected && styles.cardSelected,
        pressed && styles.cardPressed,
      ]}
    >
      {background && (
        <View style={styles.bgContainer}>
          {isImageSource ? (
            <Image source={background as ImageSourcePropType} style={styles.bgImage} resizeMode="cover" />
          ) : (
            React.createElement(background as React.ComponentType<any>, {
              width: CARD_W,
              height: CARD_H,
              style: styles.bg,
            })
          )}
        </View>
      )}
      <View style={styles.inner}>
        <View style={styles.header}>
          {!!icon && <Text style={styles.icon}>{icon}</Text>}
          <Text style={styles.title}>{title}</Text>
        </View>
        <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
          {selected && <View style={styles.checkboxDot} />}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: RADIUS,
    backgroundColor: '#f3f4f5',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'transparent',
    transform: [{ translateY: 0 }],
  },
  cardPressed: { transform: [{ translateY: 1 }] },
  cardSelected: {
    borderColor: '#f97316',
    ...Platform.select({
      ios: {
        shadowColor: '#f97316',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
      },
      android: { elevation: 6 },
    }),
  },
  bgContainer: {
    position: 'absolute',
    left: 0, right: 0, top: 0, bottom: 0,
    width: CARD_W,
    height: CARD_H,
  },
  bg: {
    opacity: 0.8,
  },
  bgImage: {
    width: CARD_W/2,
    height: CARD_H,
    opacity: 1,
  },
  inner: {
    position: 'absolute',
    left: 16, right: 16, top: 16, bottom: 16,
    justifyContent: 'space-between',
  },
  header: { flexDirection: 'row', alignItems: 'center', columnGap: 4 },
  icon: { fontSize: 18, lineHeight: 24, color: '#11141a' },
  title: { fontSize: 16, lineHeight: 24, color: '#11141a', fontWeight: '600' },
  checkbox: {
    width: 24, height: 24, borderRadius: 6,
    borderWidth: 2, borderColor: '#11141a',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkboxSelected: { borderColor: '#11141a' },
  checkboxDot: { width: 12, height: 12, borderRadius: 3, backgroundColor: '#11141a' },
});
