import React, {useMemo, useState} from 'react';
import {Image, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';

import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import styles from './RoutineScreen.styles';

const TOTAL_STEPS = 5;

const ROUTINE_OPTIONS = [
  {
    id: 'none',
    title: "I don’t use skincare",
    description: 'I currently do not use any skincare products.',
    icon: 'close',
  },
  {
    id: 'basic',
    title: 'Basic',
    description: 'I use cleanser and/or moisturizer.',
    icon: 'water',
  },
  {
    id: 'regular',
    title: 'Regular',
    description: 'I use cleanser, moisturizer and sunscreen.',
    icon: 'sunny',
  },
  {
    id: 'advanced',
    title: 'Advanced',
    description:
      'I use multiple products including serums, actives (e.g. retinol, vitamin C, etc.).',
    icon: 'flask',
  },
];

const RoutineCard = ({option, selected, onPress}) => (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    style={[styles.card, selected && styles.cardSelected]}>
    <View style={[styles.radio, selected && styles.radioSelected]}>
      {selected && (
        <Ionicons name="checkmark" size={15} color={colors.white} />
      )}
    </View>

    <View style={styles.illustrationArea}>
      <View style={[styles.iconCircle, selected && styles.iconCircleSelected]}>
        <Ionicons
          name={option.icon}
          size={42}
          color={selected ? colors.primary : colors.primaryBorder}
        />
      </View>
    </View>

    <Text style={styles.cardTitle}>{option.title}</Text>
    <Text style={styles.cardDescription}>{option.description}</Text>
  </TouchableOpacity>
);

export default function RoutineScreen({onNext, onBack, onSkip}) {
  const [selectedRoutine, setSelectedRoutine] = useState('none');

  const rows = useMemo(
    () => [ROUTINE_OPTIONS.slice(0, 2), ROUTINE_OPTIONS.slice(2, 4)],
    []
  );

  const handleNext = () => {
    onNext?.(selectedRoutine);
  };

  return (
    <LinearGradient colors={colors.gradient} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}>
          <ScreenHeader
            step={4}
            totalSteps={TOTAL_STEPS}
            onBack={onBack}
            onSkip={onSkip}
          />

          <Text style={styles.stepLabel}>STEP 4 OF {TOTAL_STEPS}</Text>

          <Text style={styles.title}>
            How would you describe your current skincare routine?
          </Text>

          <Text style={styles.subtitle}>
            This helps us understand your habits and give better recommendations.
          </Text>

          <View style={styles.grid}>
            {rows.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.gridRow}>
                {row.map(option => (
                  <RoutineCard
                    key={option.id}
                    option={option}
                    selected={selectedRoutine === option.id}
                    onPress={() => setSelectedRoutine(option.id)}
                  />
                ))}
              </View>
            ))}
          </View>

          <View style={styles.callout}>
            <View style={styles.calloutIconWrap}>
              <Ionicons name="bulb" size={22} color={colors.primary} />
            </View>

            <View style={styles.calloutDivider} />

            <View style={styles.calloutTextArea}>
              <Text style={styles.calloutTitle}>No right or wrong answer!</Text>
              <Text style={styles.calloutDescription}>
                Be honest — this helps us create a routine that actually works for you.
              </Text>
            </View>
          </View>

          <View style={styles.decorativeArea} pointerEvents="none">
            <Text style={styles.smallScript}>
              Small{'\n'}Habits{'\n'}Big Changes ♡
            </Text>

            <View style={styles.scriptBlock}>
              <Text style={styles.script}>
                Consistency{'\n'}Creates{'\n'}Results
              </Text>

              <Ionicons
                name="heart-outline"
                size={30}
                color={colors.primary}
                style={styles.heart}
              />
            </View>

            <Image
              source={require('../../assets/images/skincare.png')}
              style={styles.productImage}
              resizeMode="contain"
            />
          </View>
        </ScrollView>

        <View style={styles.buttonWrap}>
          <PrimaryButton label="Next →" onPress={handleNext} />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

