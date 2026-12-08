import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ProgressBar from './ProgressBar';
import { colors } from '../../src/components/theme/colors';

const ScreenHeader = ({ step = 1, totalSteps = 5, brand = 'GlowMate', onBack, onSkip, showSkip = true }) => (
  <View style={styles.wrap}>
    <View style={styles.row}>
      <TouchableOpacity onPress={onBack} hitSlop={10} style={styles.side}>
        <Ionicons name="arrow-back" size={26} color={colors.textDark} />
      </TouchableOpacity>

      <Text style={styles.brand}>{brand}</Text>

      {showSkip ? (
        <TouchableOpacity onPress={onSkip} hitSlop={10} style={styles.sideRight}>
          <Text style={styles.skip}>Skip</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.sideRight} />
      )}
    </View>

    <ProgressBar total={totalSteps} current={step} />
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 8,
  },
  row: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  brand: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    color: colors.textDark,
    letterSpacing: 0.2,
  },
  side: {
    width: 44,
    alignItems: 'flex-start',
  },
  sideRight: {
    minWidth: 44,
    alignItems: 'flex-end',
  },
  skip: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.primary,
  },
});

export default ScreenHeader;
