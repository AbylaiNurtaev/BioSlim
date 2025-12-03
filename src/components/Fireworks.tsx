import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface FireworkParticle {
  id: number;
  x: Animated.Value;
  y: Animated.Value;
  opacity: Animated.Value;
  scale: Animated.Value;
  color: string;
}

interface FireworksProps {
  active: boolean;
  duration?: number;
}

const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE'];

const Fireworks: React.FC<FireworksProps> = ({ active, duration = 2000 }) => {
  const [particles, setParticles] = useState<FireworkParticle[]>([]);
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (active) {
      // Создаем частицы для фейерверков
      const newParticles: FireworkParticle[] = [];
      const particleCount = 50;
      const startX = SCREEN_WIDTH / 2;
      const startY = SCREEN_HEIGHT / 2;
      
      for (let i = 0; i < particleCount; i++) {
        const angle = (Math.PI * 2 * i) / particleCount;
        const distance = 100 + Math.random() * 150;
        const endX = startX + Math.cos(angle) * distance;
        const endY = startY + Math.sin(angle) * distance;
        
        newParticles.push({
          id: i,
          x: new Animated.Value(startX),
          y: new Animated.Value(startY),
          opacity: new Animated.Value(1),
          scale: new Animated.Value(0),
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
      
      setParticles(newParticles);
      
      // Запускаем анимацию
      const animations = newParticles.map((particle) => {
        const angle = (Math.PI * 2 * particle.id) / particleCount;
        const distance = 100 + Math.random() * 150;
        const endX = startX + Math.cos(angle) * distance;
        const endY = startY + Math.sin(angle) * distance;
        
        return Animated.parallel([
          Animated.sequence([
            Animated.timing(particle.scale, {
              toValue: 1,
              duration: 200,
              useNativeDriver: false,
            }),
            Animated.timing(particle.scale, {
              toValue: 0,
              duration: duration - 200,
              useNativeDriver: false,
            }),
          ]),
          Animated.timing(particle.x, {
            toValue: endX,
            duration,
            useNativeDriver: false,
          }),
          Animated.timing(particle.y, {
            toValue: endY,
            duration,
            useNativeDriver: false,
          }),
          Animated.sequence([
            Animated.delay(duration * 0.5),
            Animated.timing(particle.opacity, {
              toValue: 0,
              duration: duration * 0.5,
              useNativeDriver: false,
            }),
          ]),
        ]);
      });
      
      animationRef.current = Animated.parallel(animations);
      animationRef.current.start(() => {
        setParticles([]);
      });
    } else {
      setParticles([]);
    }
    
    return () => {
      if (animationRef.current) {
        animationRef.current.stop();
      }
    };
  }, [active, duration]);

  if (!active || particles.length === 0) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      {particles.map((particle) => (
        <Animated.View
          key={particle.id}
          style={[
            styles.particle,
            {
              backgroundColor: particle.color,
              left: particle.x,
              top: particle.y,
              transform: [{ scale: particle.scale }],
              opacity: particle.opacity,
            },
          ]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
  },
  particle: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    shadowColor: '#FFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 4,
  },
});

export default Fireworks;

