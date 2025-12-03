import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { COLORS } from '../../constants/colors';
import { useLanguage } from '../../context/LanguageContext';

interface CalendarWeekProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
}

const CalendarWeek: React.FC<CalendarWeekProps> = ({ selectedDate, onDateSelect }) => {
  const { t } = useLanguage();
  const getWeekDates = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Сбрасываем время для корректного сравнения
    const todayDayOfWeek = today.getDay(); // 0 = воскресенье, 1 = понедельник, ..., 6 = суббота
    
    // Если сегодня воскресенье, показываем предыдущую неделю (с прошлого понедельника)
    // Иначе показываем текущую неделю (с этого понедельника)
    let startDate = new Date(today);
    if (todayDayOfWeek === 0) {
      // Воскресенье - показываем неделю с прошлого понедельника (6 дней назад)
      startDate.setDate(today.getDate() - 6);
    } else {
      // Понедельник или позже - показываем неделю с этого понедельника
      const daysFromMonday = todayDayOfWeek - 1;
      startDate.setDate(today.getDate() - daysFromMonday);
    }
    startDate.setHours(0, 0, 0, 0);
    
    const dates = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      date.setHours(0, 0, 0, 0);
      return date;
    });
    return dates;
  };

  const weekDates = getWeekDates();
  const dayLabels = t('notes.calendar.days') as string[]; // Неделя начинается с понедельника

  const CalendarDay = ({ date, dayLabel, index }: { date: Date; dayLabel: string; index: number }) => {
    const isToday = date.toDateString() === new Date().toDateString();
    const isSelected = date.toDateString() === selectedDate.toDateString();
    const animatedValue = useRef(new Animated.Value(isSelected ? 1 : 0)).current;

    useEffect(() => {
      Animated.timing(animatedValue, {
        toValue: isSelected ? 1 : 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }, [isSelected]);

    const backgroundColor = animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: isToday
        ? [COLORS.primary, COLORS.primary]
        : ['#F5F5F5', '#B0BEC5'],
    });

    const labelColor = animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: isToday
        ? ['#FFFFFF', '#FFFFFF']
        : [COLORS.textLight, '#546E7A'],
    });

    const dateColor = animatedValue.interpolate({
      inputRange: [0, 1],
      outputRange: isToday
        ? ['#FFFFFF', '#FFFFFF']
        : [COLORS.text, '#37474F'],
    });

    return (
      <TouchableOpacity onPress={() => onDateSelect(date)} activeOpacity={0.7}>
        <Animated.View style={[styles.dayItem, { backgroundColor }]}>
          <Animated.Text style={[styles.dayLabel, { color: labelColor }]}>
            {dayLabel}
          </Animated.Text>
          <Animated.Text style={[styles.dateText, { color: dateColor }]}>
            {date.getDate()}
          </Animated.Text>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.calendarContainer}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.calendarScroll}
      >
        {weekDates.map((date, index) => (
          <CalendarDay
            key={date.toISOString()}
            date={date}
            dayLabel={dayLabels[index]}
            index={index}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  calendarContainer: {
    marginBottom: 24,
  },
  calendarScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  dayItem: {
    width: 60,
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  dateText: {
    fontSize: 18,
    fontWeight: '700',
  },
});

export default CalendarWeek;

