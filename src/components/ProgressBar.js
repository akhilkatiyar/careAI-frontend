import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../../src/components/theme/colors';

export default function ProgressBar({ current = 1, total = 5 }) {
  return (
    <View style={styles.track}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[styles.segment, i < current && styles.active]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#E4E2F2',
  },
  active: {
    backgroundColor: colors.primary || '#6D5BD0',
  },
});
