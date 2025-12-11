import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Text } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { API_URL } from '../config/api';
import { COLORS } from '../constants/colors';
import { SkeletonLoader } from './SkeletonLoader';

interface ExerciseThumbnailProps {
  exerciseId: string;
  size?: number;
  width?: number;
  height?: number;
  fallbackNumber?: number;
  video?: string; // URL видео упражнения
  borderRadius?: number;
}

const ExerciseThumbnail: React.FC<ExerciseThumbnailProps> = ({
  exerciseId,
  size = 60,
  width,
  height,
  fallbackNumber,
  video,
  borderRadius = 10,
}) => {
  const finalWidth = width ?? size;
  const finalHeight = height ?? size;
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [hasError, setHasError] = useState(false);

  const videoUri = useMemo(() => {
    if (!video || !video.trim()) {
      return null;
          }
    return video.startsWith('http') ? video : `${API_URL}${video}`;
  }, [video]);

  const renderFallback = () => {
    if (fallbackNumber === undefined) {
      return null;
    }
    return (
      <View style={[styles.fallbackContainer, { width: finalWidth, height: finalHeight, borderRadius }]}>
        <Text style={[styles.fallbackText, { fontSize: Math.min(finalWidth, finalHeight) * 0.44 }]}>{fallbackNumber}</Text>
      </View>
    );
  };

  if (!videoUri || hasError) {
    return renderFallback();
  }

    return (
    <View style={[styles.container, { width: finalWidth, height: finalHeight, borderRadius }]}>
      {!isVideoReady && (
      <View style={styles.loader}>
        <SkeletonLoader width={finalWidth} height={finalHeight} borderRadius={borderRadius} />
      </View>
      )}
      <Video
        source={{ uri: encodeURI(videoUri) }}
        style={[styles.video, { opacity: isVideoReady ? 1 : 0, borderRadius }]}
        resizeMode={ResizeMode.COVER}
        shouldPlay={false}
        isMuted
        useNativeControls={false}
        onLoadStart={() => {
          setHasError(false);
          setIsVideoReady(false);
        }}
        onReadyForDisplay={() => setIsVideoReady(true)}
        onError={(error) => {
          console.error('Exercise thumbnail video error:', error);
          setHasError(true);
        }}
      />
      </View>
    );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  loader: {
    position: 'absolute',
    zIndex: 2,
  },
  video: {
    width: '100%',
    height: '100%',
  },
  fallbackContainer: {
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackText: {
    fontWeight: '700',
    color: COLORS.text,
  },
});

export default ExerciseThumbnail;