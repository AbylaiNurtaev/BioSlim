import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { COLORS } from '../constants/colors';

const BackButton = ({ onPress }) => {
  return (
    <TouchableOpacity onPress={onPress} style={styles.container}>
      <Svg width={34} height={24} viewBox="0 0 34 24">
        <Path
          d="M28 12H6M6 12L17 4M6 12L17 20"
          stroke={COLORS.text}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 34,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default BackButton;

