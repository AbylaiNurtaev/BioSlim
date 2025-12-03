import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Animated, Dimensions, Text } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface EmojiParticle {
  id: number;
  x: Animated.Value;
  y: Animated.Value;
  opacity: Animated.Value;
  scale: Animated.Value;
  emoji: string;
}

interface EmojiFireworksProps {
  active: boolean;
  duration?: number;
}

const EMOJIS = ['🎉', '✨', '🔥', '🏆', '💪', '🌟', '🎊'];

const EmojiFireworks: React.FC<EmojiFireworksProps> = ({ active, duration = 2000 }) => {
  const [particles, setParticles] = useState<EmojiParticle[]>([]);

  useEffect(() => {
    if (active) {
      const newParticles: EmojiParticle[] = [];
      const particleCount = 40;

      for (let i = 0; i < particleCount; i++) {
        const fromLeft = i % 2 === 0;
        const startX = fromLeft ? -60 : SCREEN_WIDTH + 60;
        const targetX = SCREEN_WIDTH * (0.05 + Math.random() * 0.9); // почти вся ширина

        // Старт чуть выше/вверху, чтобы покрывать весь экран
        const startY = -40 + Math.random() * (SCREEN_HEIGHT * 0.4);
        const endY = SCREEN_HEIGHT + 120;

        newParticles.push({
          id: i,
          x: new Animated.Value(startX),
          y: new Animated.Value(startY),
          opacity: new Animated.Value(0),
          scale: new Animated.Value(0.8 + Math.random() * 0.6),
          emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
        });

        const particle = newParticles[newParticles.length - 1];

        Animated.parallel([
          Animated.timing(particle.x, {
            toValue: targetX,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(particle.y, {
            toValue: endY,
            duration,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(particle.opacity, {
              toValue: 1,
              duration: duration * 0.3,
              useNativeDriver: true,
            }),
            Animated.timing(particle.opacity, {
              toValue: 0,
              duration: duration * 0.7,
              useNativeDriver: true,
            }),
          ]),
        ]).start();
      }

      setParticles(newParticles);

      const timer = setTimeout(() => {
        setParticles([]);
      }, duration);

      return () => clearTimeout(timer);
    } else {
      setParticles([]);
    }
  }, [active, duration]);

  if (!active || particles.length === 0) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      {particles.map((particle) => (
        <Animated.View
          key={particle.id}
          style={[
            styles.emojiWrapper,
            {
              transform: [
                { translateX: particle.x },
                { translateY: particle.y },
                { scale: particle.scale },
              ],
              opacity: particle.opacity,
            },
          ]}
        >
          <Text style={styles.emoji}>{particle.emoji}</Text>
        </Animated.View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
  emojiWrapper: {
    position: 'absolute',
  },
  emoji: {
    fontSize: 40,
  },
});

export default EmojiFireworks;


