import React from 'react';
import {Platform, StyleSheet, Text, View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';

export default function ScoreRing({
  percentage = 0,
  verdict = 'GOOD',
  size = 86,
  strokeWidth = 7,
  fillColor = '#0CC291',
  trackColor = '#E6ECEF',
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(percentage) || 0)));
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped / 100);

  return (
    <View style={[styles.container, {width: size, height: size}]}>
      <View style={{width: size, height: size, transform: [{rotate: '-90deg'}]}}>
        {Platform.OS === 'web' ? (
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle
              cx={center}
              cy={center}
              r={radius}
              stroke={trackColor}
              strokeWidth={strokeWidth}
              fill="none"
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              stroke={fillColor}
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        ) : (
          <Svg width={size} height={size}>
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={trackColor}
              strokeWidth={strokeWidth}
              fill="none"
            />
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={fillColor}
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        )}
      </View>
      <View style={styles.labelWrap} pointerEvents="none">
        <Text style={styles.percentText}>{clamped}%</Text>
        <Text style={[styles.verdictText, {color: fillColor}]}>{verdict}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  percentText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#3D4752',
    lineHeight: 23,
  },
  verdictText: {
    marginTop: 1,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
