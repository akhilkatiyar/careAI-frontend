import React from 'react';
import {StyleSheet, Text, TouchableOpacity} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../../src/components/theme/colors';

const PrimaryButton = ({label, onPress, showIcon = true, disabled = false}) => (
  <TouchableOpacity style={[styles.button, disabled && styles.disabled]} onPress={onPress} disabled={disabled} activeOpacity={0.85}>
    <Text style={styles.label}>{label}</Text>
    {showIcon && <Ionicons name="arrow-forward" size={22} color={colors.white} />}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  button: {
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: colors.primary,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  label: {fontSize: 20, fontWeight: '600', color: colors.white},
  disabled: {opacity: 0.45},
});

export default PrimaryButton;
