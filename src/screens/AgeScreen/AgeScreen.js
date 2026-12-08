import React, {useEffect, useRef, useState} from 'react';
import {Image, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Ionicons} from '@expo/vector-icons';

import ScreenHeader from '../../components/ScreenHeader';
import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import styles from './AgeScreen.styles';

const AGES = Array.from({length: 50}, (_, index) => index + 16);
const ITEM_HEIGHT = 48;
const PICKER_HEIGHT = 270;
const INITIAL_AGE = 28;

export default function AgeScreen({onNext, onBack}) {
  const [selectedAge, setSelectedAge] = useState(INITIAL_AGE);
  const [pickerHeight, setPickerHeight] = useState(PICKER_HEIGHT);
  const scrollRef = useRef(null);
  const scrollEndTimer = useRef(null);
  const verticalPadding = Math.max(0, (pickerHeight - ITEM_HEIGHT) / 2);

  useEffect(() => {
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: (INITIAL_AGE - AGES[0]) * ITEM_HEIGHT,
        animated: false,
      });
    }, 150);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => () => clearTimeout(scrollEndTimer.current), []);

  const scrollToAge = age => {
    const safeAge = Math.max(AGES[0], Math.min(age, AGES[AGES.length - 1]));
    setSelectedAge(safeAge);
    scrollRef.current?.scrollTo({
      y: (safeAge - AGES[0]) * ITEM_HEIGHT,
      animated: true,
    });
  };

  const updateSelectedFromOffset = contentOffsetY => {
    const selectedIndex = Math.round(contentOffsetY / ITEM_HEIGHT);
    const safeIndex = Math.max(0, Math.min(selectedIndex, AGES.length - 1));
    const nextAge = AGES[safeIndex];
    setSelectedAge(previousAge => (previousAge === nextAge ? previousAge : nextAge));
  };

  const handleScroll = event => {
    updateSelectedFromOffset(event.nativeEvent.contentOffset.y);
  };

  const snapToNearestAge = contentOffsetY => {
    const index = Math.round(contentOffsetY / ITEM_HEIGHT);
    const safeIndex = Math.max(0, Math.min(index, AGES.length - 1));
    const targetOffset = safeIndex * ITEM_HEIGHT;
    setSelectedAge(AGES[safeIndex]);
    if (Math.abs(targetOffset - contentOffsetY) > 0.5) {
      scrollRef.current?.scrollTo({y: targetOffset, animated: true});
    }
  };

  const handleScrollEnd = event => {
    clearTimeout(scrollEndTimer.current);
    snapToNearestAge(event.nativeEvent.contentOffset.y);
  };

  const handleScrollEndDrag = event => {
    const contentOffsetY = event.nativeEvent.contentOffset.y;
    clearTimeout(scrollEndTimer.current);
    scrollEndTimer.current = setTimeout(() => {
      snapToNearestAge(contentOffsetY);
    }, 120);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader
        step={2}
        totalSteps={2}
        brand="SkinAI"
        showSkip={false}
        onBack={onBack}
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.stepLabel}>STEP 2 OF 2</Text>
        <Text style={styles.title}>How old are you?</Text>
        <Text style={styles.subtitle}>
          Your age helps us provide more personalized skincare recommendations.
        </Text>

        <View style={styles.bodyArea}>
          <View style={styles.pickerColumn}>
            <TouchableOpacity
              style={[styles.arrowButton, styles.arrowUp]}
              onPress={() => scrollToAge(selectedAge - 1)}
              disabled={selectedAge === AGES[0]}
              activeOpacity={0.8}>
              <Ionicons name="chevron-up" size={22} color={colors.primary} />
            </TouchableOpacity>

            <View
              style={styles.pickerFrame}
              onLayout={event => setPickerHeight(event.nativeEvent.layout.height)}>
              <ScrollView
                ref={scrollRef}
                style={styles.picker}
                contentContainerStyle={[
                  styles.pickerContent,
                  {paddingVertical: verticalPadding},
                ]}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_HEIGHT}
                decelerationRate="fast"
                scrollEventThrottle={16}
                onScroll={handleScroll}
                onMomentumScrollBegin={() => clearTimeout(scrollEndTimer.current)}
                onMomentumScrollEnd={handleScrollEnd}
                onScrollEndDrag={handleScrollEndDrag}>
                {AGES.map(age => {
                  const isSelected = age === selectedAge;
                  return (
                    <TouchableOpacity
                      key={age}
                      style={[styles.ageItem, isSelected && styles.ageItemSelected]}
                      onPress={() => scrollToAge(age)}
                      activeOpacity={0.8}>
                      <Text style={[styles.ageText, isSelected && styles.ageTextSelected]}>
                        {age}
                      </Text>
                      {isSelected && <Text style={styles.yearsLabel}>years</Text>}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <TouchableOpacity
              style={[styles.arrowButton, styles.arrowDown]}
              onPress={() => scrollToAge(selectedAge + 1)}
              disabled={selectedAge === AGES[AGES.length - 1]}
              activeOpacity={0.8}>
              <Ionicons name="chevron-down" size={22} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.imageFrame}>
            <Image
              source={require('../../assets/images/skincare.png')}
              style={styles.productImage}
              resizeMode="contain"
              pointerEvents="none"
            />
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton label="Next" onPress={() => onNext?.(selectedAge)} />
        <Text style={styles.tagline}>A healthier, happier you</Text>
      </View>
    </SafeAreaView>
  );
}
