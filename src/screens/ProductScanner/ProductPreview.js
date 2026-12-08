import React from 'react';
import {Image, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {SafeAreaView} from 'react-native-safe-area-context';
import PrimaryButton from '../../components/PrimaryButton';
import {colors} from '../../components/theme/colors';
import styles from './ProductScanner.styles';

export default function ProductPreview({
  photos,
  onRetakeIngredients,
  onRetakeBarcode,
  onUsePhotos,
}) {
  const ingredientsUri = photos?.ingredientsImage?.uri;
  const barcodeUri = photos?.barcodeImage?.uri;
  const barcodeValue = photos?.barcode || '';

  return (
    <SafeAreaView style={styles.preview}>
      <View style={styles.header}>
        <Text style={styles.brand}>
          {barcodeUri || barcodeValue ? 'Review photos' : 'Review photo'}
        </Text>
        <Ionicons name="checkmark-circle-outline" size={27} color={colors.primary} />
      </View>

      <ScrollView
        contentContainerStyle={{gap: 14, paddingVertical: 14}}
        showsVerticalScrollIndicator={false}>
        <View style={styles.ingredientCard}>
          <Text style={styles.ingredientName}>1. Product Ingredients Photo</Text>
          {ingredientsUri ? (
            <Image
              source={{uri: ingredientsUri}}
              style={{
                width: '100%',
                height: 200,
                borderRadius: 14,
                marginTop: 10,
                backgroundColor: '#ECE9F5',
              }}
              resizeMode="contain"
            />
          ) : null}
          <TouchableOpacity
            onPress={onRetakeIngredients}
            style={{marginTop: 10, alignSelf: 'flex-start'}}>
            <Text style={{color: colors.primary, fontWeight: '700'}}>
              Retake Ingredients Photo
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.ingredientCard}>
          <Text style={styles.ingredientName}>2. Product Barcode (Optional)</Text>
          {barcodeValue ? <Text style={[styles.ingredientDescription, {color: colors.primary, fontWeight: '800'}]}>Detected: {barcodeValue}</Text> : null}
          {barcodeUri ? (
            <>
              <Image
                source={{uri: barcodeUri}}
                style={{
                  width: '100%',
                  height: 180,
                  borderRadius: 14,
                  marginTop: 10,
                  backgroundColor: '#ECE9F5',
                }}
                resizeMode="contain"
              />
              <TouchableOpacity
                onPress={onRetakeBarcode}
                style={{marginTop: 10, alignSelf: 'flex-start'}}>
                <Text style={{color: colors.primary, fontWeight: '700'}}>
                  Retake Barcode Photo
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.ingredientDescription}>
                Barcode skipped. You can analyze now or add a barcode photo for faster matching.
              </Text>
              <TouchableOpacity
                onPress={onRetakeBarcode}
                style={{marginTop: 10, alignSelf: 'flex-start'}}>
                <Text style={{color: colors.primary, fontWeight: '700'}}>
                  + Add Barcode Photo
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>

      <View style={styles.previewActions}>
        <PrimaryButton
          label="Send to AI & Analyze"
          onPress={() => onUsePhotos(photos)}
        />
      </View>
    </SafeAreaView>
  );
}
