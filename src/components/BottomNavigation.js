import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {colors} from './theme/colors';
import styles from './BottomNavigation.styles';

const ITEMS = [
  {key: 'home', label: 'Home', icon: 'home-outline'},
  {key: 'scan', label: 'Scan', icon: 'scan-outline'},
  {key: 'history', label: 'History', icon: 'time-outline'},
  {key: 'profile', label: 'Profile', icon: 'person-outline'},
];

export default function BottomNavigation({activeTab, onNavigate}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, {paddingBottom: insets.bottom}]}>
      {ITEMS.map(item => {
        const active = item.key === activeTab;
        return (
          <TouchableOpacity
            key={item.key}
            style={styles.item}
            onPress={() => onNavigate?.(item.key)}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{selected: active}}>
            <Ionicons
              name={item.icon}
              size={25}
              color={active ? colors.primary : '#9993AB'}
            />
            <Text style={[styles.label, active && styles.activeLabel]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
