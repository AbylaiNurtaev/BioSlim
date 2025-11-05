import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import BackButton from './BackButton';
import ProgressBar from './ProgressBar';
import { COLORS } from '../constants/colors';

const NavBar = ({ onBack, currentStep, totalSteps }) => {
  const percentage = Math.round((currentStep / totalSteps) * 100);
  
  return (
    <View style={styles.container}>
      <BackButton onPress={onBack} />
      <ProgressBar current={currentStep} total={totalSteps} />
      <View style={styles.percentageContainer}>
        <Text style={styles.percentageText}>{percentage}%</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    height: 50,
  },
  percentageContainer: {
    width: 45,
    height: 24,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  percentageText: {
    fontSize: 14,
    color: COLORS.text,
    fontWeight: '600',
  },
});

export default NavBar;

