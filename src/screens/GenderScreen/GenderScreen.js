import React, {useState} from 'react';
import {Image, ScrollView, Text, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {MaterialCommunityIcons} from '@expo/vector-icons';

import ScreenHeader from '../../components/ScreenHeader';
import GenderCard from '../../components/GenderCard';
import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import styles from './GenderScreen.styles';

const TOTAL_STEPS = 2;

const GENDER_OPTIONS = [
  {id: 'male', title: 'Male', image: require('../../assets/images/male.png')},
  {id: 'female', title: 'Female', image: require('../../assets/images/female.png')},
  {id: 'other', title: 'Other'},
];

const CARE_FEATURES = [
  {icon: 'bottle-tonic-outline', label: 'Skin Care'},
  {icon: 'bottle-tonic-plus-outline', label: 'Hair Care'},
  {icon: 'tube', label: 'Body Care'},
  {icon: 'razor-single-edge', label: '& More'},
];

export default function GenderScreen({onNext, onBack}) {
  const [selectedGender, setSelectedGender] = useState(null);

  return (
    <LinearGradient colors={colors.gradient} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <ScreenHeader
            step={1}
            totalSteps={TOTAL_STEPS}
            brand="SkinAI"
            showSkip={false}
            onBack={onBack}
          />

          <Text style={styles.stepLabel}>STEP 1 OF {TOTAL_STEPS}</Text>
          <Text style={styles.title}>Help us personalize your product insights</Text>
          <Text style={styles.subtitle}>
            Tell us a bit about yourself so we can give you more accurate skincare, haircare,
            and body care recommendations.
          </Text>

          <View style={styles.cardsRow}>
            {GENDER_OPTIONS.map(option => (
              <GenderCard
                key={option.id}
                option={option}
                selected={selectedGender === option.id}
                onPress={() => setSelectedGender(option.id)}
              />
            ))}
          </View>

          <View style={styles.promoCard}>
            <View style={styles.promoCopy}>
              <Text style={styles.promoTitle}>Personal Care{ '\n' }Insights for{ '\n' }Everyone</Text>
              <View style={styles.promoDivider} />
              <View style={styles.careFeatures}>
                {CARE_FEATURES.map((feature, index) => (
                  <View key={feature.label} style={[styles.careFeature, index > 0 && styles.careFeatureBorder]}>
                    <MaterialCommunityIcons name={feature.icon} size={22} color="#6B54BC" />
                    <Text style={styles.careLabel}>{feature.label}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={styles.promoImageFrame}>
              <Image
                source={require('../../assets/images/products.png')}
                style={styles.promoImage}
                resizeMode="contain"
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.buttonWrap}>
          <PrimaryButton
            label="Next"
            onPress={() => onNext?.(selectedGender)}
            disabled={!selectedGender}
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}
