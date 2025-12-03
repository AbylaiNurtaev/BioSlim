import React, { useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';

interface FireworksProps {
  visible: boolean;
  onComplete?: () => void;
}

const Fireworks: React.FC<FireworksProps> = ({ visible, onComplete }) => {
  const particlesCount = 30;
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  
  const particlesDataRef = useRef(
    Array.from({ length: particlesCount }, (_, index) => {
      const isLeft = index < particlesCount / 2;
      const particleIndex = index % (particlesCount / 2);
      const angle = (particleIndex / (particlesCount / 2)) * 180 - 90;
      const distance = 150 + Math.random() * 100;
      const radians = (angle * Math.PI) / 180;
      const translateX = Math.cos(radians) * distance * (isLeft ? -1 : 1);
      const translateY = Math.sin(radians) * distance - 50;
      const delay = Math.random() * 100;
      const duration = 1000 + Math.random() * 300;
      const scale = 1.3 + Math.random() * 0.3;
      const rotate = Math.random() * 360;
      const leftPos = isLeft 
        ? (screenWidth * 0.05 + Math.random() * screenWidth * 0.1)
        : (screenWidth * 0.85 + Math.random() * screenWidth * 0.1);
      const topPos = screenHeight * 0.4 + Math.random() * screenHeight * 0.2;
      
      return {
        translateX,
        translateY,
        delay,
        duration,
        scale,
        rotate,
        leftPos,
        topPos,
      };
    })
  ).current;
  
  const animationsRef = useRef(
    Array.from({ length: particlesCount }, () => ({
      translateY: new Animated.Value(0),
      translateX: new Animated.Value(0),
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0),
      rotate: new Animated.Value(0),
    }))
  ).current;

  React.useEffect(() => {
    if (visible) {
      animationsRef.forEach((anim, index) => {
        const particleData = particlesDataRef[index];

        anim.translateY.setValue(0);
        anim.translateX.setValue(0);
        anim.opacity.setValue(0);
        anim.scale.setValue(0);
        anim.rotate.setValue(0);

        Animated.parallel([
          Animated.timing(anim.translateY, {
            toValue: particleData.translateY,
            duration: particleData.duration,
            delay: particleData.delay,
            useNativeDriver: true,
          }),
          Animated.timing(anim.translateX, {
            toValue: particleData.translateX,
            duration: particleData.duration,
            delay: particleData.delay,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(anim.opacity, {
              toValue: 1,
              duration: 150,
              delay: particleData.delay,
              useNativeDriver: true,
            }),
            Animated.timing(anim.opacity, {
              toValue: 0,
              duration: 850,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.spring(anim.scale, {
              toValue: particleData.scale,
              tension: 50,
              friction: 3,
              delay: particleData.delay,
              useNativeDriver: true,
            }),
            Animated.timing(anim.scale, {
              toValue: 0,
              duration: 500,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(anim.rotate, {
            toValue: particleData.rotate,
            duration: 1000,
            delay: particleData.delay,
            useNativeDriver: true,
          }),
        ]).start();
      });

      if (onComplete) {
        onComplete();
      }
    }
  }, [visible]);

  if (!visible) return null;

  const emojis = ['🎉', '✨', '🌟', '💫', '⭐', '🎊', '🎈', '🎁', '🎀', '🏆', '🥳', '🎊', '✨', '🌟', '💫'];

  return (
    <View style={styles.fireworksContainer} pointerEvents="none">
      {Array.from({ length: particlesCount }, (_, index) => {
        const anim = animationsRef[index];
        const particleData = particlesDataRef[index];
        const emojiIndex = index % emojis.length;
        return (
          <Animated.View
            key={index}
            style={[
              styles.fireworkParticle,
              {
                left: particleData.leftPos,
                top: particleData.topPos,
                transform: [
                  { translateX: anim.translateX },
                  { translateY: anim.translateY },
                  { scale: anim.scale },
                  { rotate: anim.rotate.interpolate({
                    inputRange: [0, 360],
                    outputRange: ['0deg', '360deg'],
                  })},
                ],
                opacity: anim.opacity,
              },
            ]}
          >
            <Text style={styles.fireworkEmoji}>{emojis[emojiIndex]}</Text>
          </Animated.View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  fireworksContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  fireworkParticle: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fireworkEmoji: {
    fontSize: 32,
  },
});

export default Fireworks;

