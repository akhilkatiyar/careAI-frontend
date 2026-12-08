import React, {useMemo, useState} from 'react';
import {Image, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';

import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import styles from './SunExposureScreen.styles';

const TOTAL_STEPS = 5;

const SUN_EXPOSURE_OPTIONS = [
  {
    id: 'less_than_30',
    title: 'Less than 30 min/day',
    description:
      'I’m indoors most of the time (e.g. work from home, office).',
    icon: 'home',
  },
  {
    id: '30_min_1_hour',
    title: '30 min – 1 hour',
    description: 'Short time outdoors (e.g. commuting, quick errands).',
    icon: 'walk',
  },
  {
    id: '1_3_hours',
    title: '1 – 3 hours',
    description: 'Moderate outdoor time (e.g. work, college, travel).',
    icon: 'business',
  },
  {
    id: '3_plus_hours',
    title: '3+ hours',
    description:
      'I spend a lot of time outdoors (e.g. sports, outdoor work, frequent travel).',
    icon: 'sunny',
  },
];

const SunExposureCard = ({option, selected, onPress}) => (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    style={[styles.card, selected && styles.cardSelected]}>
    <View style={[styles.radio, selected && styles.radioSelected]}>
      {selected && <Ionicons name="checkmark" size={14} color={colors.white} />}
    </View>

    <View style={styles.illustrationArea}>
      <View style={[styles.iconCircle, selected && styles.iconCircleSelected]}>
        <Ionicons
          name={option.icon}
          size={28}
          color={selected ? colors.primary : colors.primaryBorder}
        />
      </View>
    </View>

    <Text style={styles.cardTitle}>{option.title}</Text>
    <Text style={styles.cardDescription}>{option.description}</Text>
  </TouchableOpacity>
);

export default function SunExposureScreen({onNext, onBack, onSkip}) {
  const [selectedSunExposure, setSelectedSunExposure] = useState('less_than_30');

  const rows = useMemo(
    () => [SUN_EXPOSURE_OPTIONS.slice(0, 2), SUN_EXPOSURE_OPTIONS.slice(2, 4)],
    []
  );

  const handleNext = () => {
    onNext?.(selectedSunExposure);
  };

  const handleSkip = () => {
    onSkip?.(selectedSunExposure);
  };

  return (
    <LinearGradient colors={colors.gradient} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}>
          <ScreenHeader
            step={5}
            totalSteps={TOTAL_STEPS}
            onBack={onBack}
            onSkip={handleSkip}
          />

          <Text style={styles.stepLabel}>STEP 5 OF {TOTAL_STEPS}</Text>

          <Text style={styles.title}>
            How much time do you usually spend in the sun?
          </Text>

          <Text style={styles.subtitle}>
            Sun exposure helps us understand your skin’s needs and recommend the
            right protection.
          </Text>

          <View style={styles.grid}>
            {rows.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.gridRow}>
                {row.map(option => (
                  <SunExposureCard
                    key={option.id}
                    option={option}
                    selected={selectedSunExposure === option.id}
                    onPress={() => setSelectedSunExposure(option.id)}
                  />
                ))}
              </View>
            ))}
          </View>

          <View style={styles.callout}>
            <View style={styles.calloutIconWrap}>
              <Ionicons
                name="shield-checkmark"
                size={22}
                color={colors.primary}
              />
            </View>

            <View style={styles.calloutDivider} />

            <View style={styles.calloutTextArea}>
              <Text style={styles.calloutTitle}>Sun protection matters</Text>
              <Text style={styles.calloutDescription}>
                UV exposure can cause premature aging, dark spots and skin
                damage. We’ll suggest the best protection for you.
              </Text>
            </View>
          </View>

          <View style={styles.decorativeArea} pointerEvents="none">
            <Text style={styles.script}>Good{"\n"}Skin{"\n"}Brighter{"\n"}Days ♡</Text>

            <Image
              source={require('../../assets/images/skincare.png')}
              style={styles.productImage}
              resizeMode="contain"
            />
          </View>
        </ScrollView>

        <View style={styles.buttonWrap}>
          <PrimaryButton label="Next →" onPress={handleNext} />

          <View style={styles.footerTaglineRow}>
            <View style={styles.footerLine} />
            <Text style={styles.footerTagline}>HEALTHY SKIN BRIGHTER YOU</Text>
            <View style={styles.footerLine} />
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
