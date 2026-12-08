import React, {useMemo, useState} from 'react';
import {Image, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';

import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import styles from './SkinTypeScreen.styles';

const TOTAL_STEPS = 5;

const SKIN_TYPES = [
  {
    id: 'oily',
    title: 'Oily',
    description: 'Shiny appearance, larger pores',
    icon: 'water',
  },
  {
    id: 'dry',
    title: 'Dry',
    description: 'Feels tight, may look flaky',
    icon: 'leaf',
  },
  {
    id: 'combination',
    title: 'Combination',
    description: 'Oily in some areas (dull in others)',
    icon: 'color-filter',
  },
  {
    id: 'normal',
    title: 'Normal',
    description: 'Balanced, not too oily or dry',
    icon: 'sparkles',
  },
  {
    id: 'sensitive',
    title: 'Sensitive',
    description: 'Easily reacts, may get red or itchy',
    icon: 'rose',
  },
  {
    id: 'not_sure',
    title: 'Not sure',
    description: 'Help me figure it out',
    icon: 'help',
  },
];

const SkinTypeCard = ({option, selected, onPress}) => (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    style={[styles.card, selected && styles.cardSelected]}>
    <View style={[styles.radio, selected && styles.radioSelected]}>
      {selected ? (
        <Ionicons name="checkmark" size={14} color={colors.white} />
      ) : null}
    </View>

    <View style={styles.illustrationArea}>
      <View
        style={[
          styles.iconCircle,
          option.id === 'not_sure' && styles.iconCircleQuestion,
          selected && styles.iconCircleSelected,
        ]}>
        <Ionicons
          name={option.icon}
          size={28}
          color={
            option.id === 'not_sure'
              ? colors.primary
              : selected
                ? colors.primary
                : colors.primaryBorder
          }
        />
      </View>
    </View>

    <Text style={styles.cardTitle}>{option.title}</Text>
    <Text style={styles.cardDescription}>{option.description}</Text>
  </TouchableOpacity>
);

export default function SkinTypeScreen({onNext, onBack, onSkip}) {
  const [selectedSkinType, setSelectedSkinType] = useState('oily');

  const rows = useMemo(
    () => [SKIN_TYPES.slice(0, 3), SKIN_TYPES.slice(3, 6)],
    []
  );

  const handleNext = () => {
    onNext?.(selectedSkinType);
  };

  const handleSkip = () => {
    onSkip?.(selectedSkinType);
  };

  return (
    <LinearGradient colors={colors.gradient} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}>
          <ScreenHeader
            step={3}
            totalSteps={TOTAL_STEPS}
            onBack={onBack}
            onSkip={handleSkip}
          />

          <Text style={styles.stepLabel}>STEP 3 OF {TOTAL_STEPS}</Text>

          <Text style={styles.title}>What is your skin type?</Text>

          <Text style={styles.subtitle}>
            Your skin type helps us recommend the right products and routine for
            you.
          </Text>

          <View style={styles.grid}>
            {rows.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.gridRow}>
                {row.map(option => (
                  <SkinTypeCard
                    key={option.id}
                    option={option}
                    selected={selectedSkinType === option.id}
                    onPress={() => setSelectedSkinType(option.id)}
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
              <Text style={styles.calloutTitle}>Not sure?</Text>
              <Text style={styles.calloutDescription}>
                That’s okay! You can select “Not sure” and we’ll help determine
                your skin type from your selfie.
              </Text>
            </View>
          </View>

          <View style={styles.decorativeArea} pointerEvents="none">
            <Text style={styles.script}>
              Better{"\n"}
              Skin{"\n"}
              Brighter You ♡
            </Text>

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
            <Text style={styles.footerTagline}>SMALL STEPS BIGGER GLOW</Text>
            <View style={styles.footerLine} />
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

