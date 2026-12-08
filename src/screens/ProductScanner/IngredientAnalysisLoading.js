import React, {useEffect, useState} from 'react';
import {ActivityIndicator, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import {analyzeProductPhotos} from '../../services/ingredientAnalysis';
import styles from './ProductScanner.styles';

export default function IngredientAnalysisLoading({
  photos,
  userData = {},
  authToken,
  onAuthRequired,
  onRetry,
  onComplete,
}) {
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    analyzeProductPhotos(photos, {
      skinType: userData.skinType,
      routine: userData.routine,
      sunExposure: userData.sunExposure,
      age: userData.age,
      token: authToken,
    })
      .then(report => {
        if (active) {
          onComplete(report);
        }
      })
      .catch(err => {
        if (!active) return;
        if (err?.status === 401 || err?.status === 403) {
          onAuthRequired?.();
          return;
        }
        setErrorMessage(err?.message || 'Unable to analyze product photos.');
      });
    return () => {
      active = false;
    };
  }, [photos, userData, authToken, onAuthRequired, onComplete]);

  if (errorMessage) {
    return (
      <SafeAreaView style={styles.loading}>
        <Text style={styles.loadingTitle}>Analysis could not complete</Text>
        <Text style={styles.loadingText}>{errorMessage}</Text>
        <View style={{marginTop: 20, width: '100%', maxWidth: 260}}>
          <PrimaryButton label="Back to Photos" onPress={onRetry} showIcon={false} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.loading}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loadingTitle}>Analyzing your product…</Text>
      <Text style={styles.loadingText}>
        Sending your product photo{photos?.barcodeImage ? 's' : ''} to AI and checking formula safety.
      </Text>
    </SafeAreaView>
  );
}
