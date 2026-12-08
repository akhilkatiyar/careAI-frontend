import React from 'react';
import {Image, ScrollView, Text, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';

import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import styles from './WelcomeScreen.styles';

const FEATURES = [
  {icon: 'scan-outline', label: 'Product\nScanner'},
  {icon: 'flask-outline', label: 'Ingredient\nInsights'},
  {icon: 'clipboard-outline', label: 'Product\nReviews'},
];

export default function WelcomeScreen({onSignUp, onLogin, onGetStarted}) {
  return (
    <LinearGradient colors={colors.gradient} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.logoMark}>
              <Ionicons name="sparkles" size={22} color={colors.primary} />
            </View>
            <Text style={styles.brandName}>SkinAI</Text>
            <Text style={styles.brandTagline}>YOUR SKIN, UNDERSTOOD</Text>
          </View>

          <View style={styles.heroCard}>
            <Text style={styles.eyebrow}>PERSONAL CARE, MADE SIMPLE</Text>
            <Text style={styles.title}>Beyond the label.</Text>
            <Text style={styles.subHeading}>Inside the product.</Text>
            <Text style={styles.subtitle}>
              Discover what helps, what to review, and how to choose better products.
            </Text>
            <View style={styles.heroImageFrame}>
              <Image source={require('../../assets/images/couple.png')} style={styles.heroImage} resizeMode="cover" />
            </View>
          </View>

          <View style={styles.features}>
            {FEATURES.map(feature => (
              <View key={feature.label} style={styles.featureCard}>
                <View style={styles.featureIcon}>
                  <Ionicons name={feature.icon} size={22} color={colors.primary} />
                </View>
                <Text style={styles.featureLabel}>{feature.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.actionArea}>
            <PrimaryButton label="Get Started" onPress={onGetStarted || onSignUp} />
          </View>
          <Text style={styles.footer}>Smarter choices for your everyday personal care.</Text>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}
