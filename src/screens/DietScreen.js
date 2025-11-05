import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NavBar from '../components/NavBar';
import DietCard from '../components/DietCard';
import { useOnboarding } from '../context/OnboardingContext';
import { COLORS } from '../constants/colors';

const DietScreen = ({ navigation }) => {
  const { userData, updateUserData } = useOnboarding();
  const [selected, setSelected] = useState(userData.diet);

  const diets = [
    {
      value: 'classic',
      title: 'Сбалансированное питание',
      description: 'Разнообразный рацион без ограничений',
      emoji: '🍽️',
      color: '#3b82f6',
      tags: ['Мясо', 'Рыба', 'Овощи', 'Фрукты'],
    },
    {
      value: 'vegetarian',
      title: 'Вегетарианство',
      description: 'Без мяса и рыбы',
      emoji: '🥗',
      color: '#10b981',
      tags: ['Яйца', 'Молочные', 'Овощи', 'Зерновые'],
    },
    {
      value: 'vegan',
      title: 'Веганство',
      description: 'Только растительная пища',
      emoji: '🌱',
      color: '#22c55e',
      tags: ['Растения', 'Орехи', 'Злаки', 'Бобовые'],
    },
    {
      value: 'keto',
      title: 'Кето-диета',
      description: 'Низкоуглеводное питание',
      emoji: '🥑',
      color: '#8b5cf6',
      tags: ['Жиры', 'Белки', 'Низкие углеводы'],
    },
    {
      value: 'paleo',
      title: 'Палео',
      description: 'Питание как у предков',
      emoji: '🥩',
      color: '#f59e0b',
      tags: ['Мясо', 'Овощи', 'Орехи', 'Семена'],
    },
    {
      value: 'mediterranean',
      title: 'Средиземноморская',
      description: 'Рыба, оливковое масло, овощи',
      emoji: '🐟',
      color: '#06b6d4',
      tags: ['Рыба', 'Оливковое масло', 'Овощи'],
    },
    {
      value: 'other',
      title: 'Другое',
      description: 'Индивидуальный план питания',
      emoji: '🍴',
      color: '#6b7280',
      tags: ['Свой подход', 'Персонализация'],
    },
  ];

  const handleSelect = (value) => {
    setSelected(value);
    updateUserData('diet', value);
    
    // Маппинг на dietType для API
    let dietType = 'другое';
    if (value === 'classic') dietType = 'всеядное';
    else if (value === 'vegetarian') dietType = 'вегетарианство';
    else if (value === 'vegan') dietType = 'веганство';
    else if (value === 'keto') dietType = 'кето';
    else if (value === 'paleo') dietType = 'палео';
    else if (value === 'mediterranean') dietType = 'средиземноморская';
    
    updateUserData('dietType', dietType);
    
    setTimeout(() => {
      navigation.navigate('Results');
    }, 400);
  };

  return (
    <SafeAreaView style={styles.container}>
      <NavBar
        onBack={() => navigation.goBack()}
        currentStep={9}
        totalSteps={10}
      />
      
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Ваш тип питания</Text>
          <Text style={styles.subtitle}>
            Выберите стиль питания для персонализированных рецептов
          </Text>
        </View>

        <View style={styles.dietsContainer}>
          {diets.map((diet) => (
            <DietCard
              key={diet.value}
              title={diet.title}
              description={diet.description}
              emoji={diet.emoji}
              tags={diet.tags}
              color={diet.color}
              selected={selected === diet.value}
              onPress={() => handleSelect(diet.value)}
            />
          ))}
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoIcon}>🥗</Text>
          <Text style={styles.infoText}>
            Мы подберем рецепты и макронутриенты согласно вашему стилю питания
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  headerContainer: {
    marginTop: 32,
    marginBottom: 32,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.textLight,
    lineHeight: 22,
  },
  dietsContainer: {
    marginBottom: 20,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    backgroundColor: '#f0fdf4',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  infoIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#166534',
    lineHeight: 20,
  },
});

export default DietScreen;

