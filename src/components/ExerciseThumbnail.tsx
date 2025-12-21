import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Text, Platform } from 'react-native';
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
  
  // Таймаут для загрузки видео превью
  React.useEffect(() => {
    if (!videoUri) return;
    
    const timeout = setTimeout(() => {
      if (!isVideoReady && !hasError) {
        console.log('Thumbnail video load timeout, showing fallback');
        setHasError(true);
      }
    }, 5000); // 5 секунд таймаут
    
    return () => clearTimeout(timeout);
  }, [videoUri, isVideoReady, hasError]);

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
        onLoad={() => {
          // На Android пробуем показать видео после загрузки
          if (Platform.OS === 'android') {
            setTimeout(() => {
              setIsVideoReady(true);
            }, 100);
          }
        }}
        onReadyForDisplay={() => {
          setIsVideoReady(true);
        }}
        onPlaybackStatusUpdate={(status) => {
          // Обрабатываем ошибки воспроизведения для превью
          if (!status.isLoaded && 'error' in status && status.error) {
            const errorMessage = String(status.error);
            console.error('Exercise thumbnail playback status error:', errorMessage);
            // На Android эмуляторе показываем fallback при ошибке декодера
            if (Platform.OS === 'android' && (errorMessage.includes('Decoder') || errorMessage.includes('goldfish'))) {
              // На эмуляторе не можем показать превью, используем fallback
              setHasError(true);
            } else {
              // На реальных устройствах тоже показываем fallback при ошибке
              setHasError(true);
            }
          } else if (status.isLoaded) {
            // Видео успешно загружено
            setIsVideoReady(true);
          }
        }}
        onError={(error) => {
          const errorMessage = String(error);
          console.error('Exercise thumbnail video error:', errorMessage);
          // При любой ошибке показываем fallback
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