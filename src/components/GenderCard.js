import React from 'react';
import {Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import Svg, {Circle, Path} from 'react-native-svg';
import {colors} from '../../src/components/theme/colors';

const PrivacyShieldIcon = () => (
  <Svg width={64} height={64} viewBox="0 0 100 100" fill="none">
    <Path d="M50 7C38 20 25 23 15 26v22c0 21 14 35 35 45 21-10 35-24 35-45V26C75 23 62 20 50 7Z" stroke={colors.primary} strokeWidth={7} strokeLinejoin="round" />
    <Circle cx="50" cy="43" r="9" fill={colors.primary} />
    <Path d="M33 66c2-11 9-16 17-16s15 5 17 16M50 51v17M43 62h14" stroke={colors.primary} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="m37 31-7-7m7 0h-7v7m26 0 7-7m-7 0h7v7" stroke={colors.primary} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const GenderCard = ({option, selected, onPress}) => (
  <TouchableOpacity
    style={[styles.card, selected && styles.cardSelected]}
    onPress={onPress}
    activeOpacity={0.85}>
    <View style={[styles.radio, selected && styles.radioSelected]}>
      {selected && <Ionicons name="checkmark" size={15} color={colors.white} />}
    </View>

    <View style={styles.avatarArea}>
      {option.image ? (
        <Image
          source={option.image}
          style={styles.avatarImage}
          resizeMode="contain"
        />
      ) : (
        <View style={styles.iconCircle}>
          <PrivacyShieldIcon />
        </View>
      )}
    </View>

    <Text style={styles.label}>{option.title}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    height: 200,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 16,
    paddingHorizontal: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  cardSelected: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primaryLight,
  },
  radio: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: '#CFC8E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  avatarArea: {
    width: '100%',
    height: 125,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarImage: {width: '100%', height: '100%'},
  iconCircle: {
    marginTop: 20,
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 21,
    color: colors.textDark,
    textAlign: 'center',
  },
});

export default GenderCard;
