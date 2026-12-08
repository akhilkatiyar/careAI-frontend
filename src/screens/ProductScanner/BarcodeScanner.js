import React, {useEffect, useMemo, useState} from 'react';
import {Animated, Easing, KeyboardAvoidingView, Linking, Platform, Text, TextInput, TouchableOpacity, Vibration, View} from 'react-native';
import {CameraView, useCameraPermissions} from 'expo-camera';
import {Ionicons} from '@expo/vector-icons';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors} from '../../components/theme/colors';
import styles from './ProductScanner.styles';

const BARCODE_TYPES = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'itf14'];

function checksumValid(value) {
  const digits = value.split('').map(Number);
  if (![8, 12, 13].includes(digits.length) || digits.some(Number.isNaN)) return true;
  const check = digits.pop();
  let sum = 0;
  for (let index = digits.length - 1, position = 0; index >= 0; index -= 1, position += 1) {
    sum += digits[index] * (position % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10 === check;
}

function validateBarcode(value) {
  const normalized = value.replace(/\s/g, '');
  if (!/^\d+$/.test(normalized)) return 'Use numbers only for retail barcodes.';
  if (![6, 8, 12, 13, 14].includes(normalized.length)) return 'Enter a 6, 8, 12, 13, or 14 digit barcode.';
  if (!checksumValid(normalized)) return 'The barcode check digit is invalid.';
  return '';
}

export default function BarcodeScanner({ingredientsImage, initialBarcode = '', onBack, onComplete}) {
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [detected, setDetected] = useState(initialBarcode || '');
  const [scanned, setScanned] = useState(Boolean(initialBarcode));
  const [manualOpen, setManualOpen] = useState(false);
  const [manualValue, setManualValue] = useState(initialBarcode || '');
  const [error, setError] = useState('');
  const [scanLinePosition] = useState(() => new Animated.Value(-60));

  const currentValue = manualOpen ? manualValue : detected;
  const currentError = useMemo(() => (manualOpen ? validateBarcode(manualValue) : ''), [manualOpen, manualValue]);

  useEffect(() => {
    if (scanned || manualOpen) return undefined;
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(scanLinePosition, {toValue: 60, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true}),
      Animated.timing(scanLinePosition, {toValue: -60, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true}),
    ]));
    animation.start();
    return () => animation.stop();
  }, [manualOpen, scanLinePosition, scanned]);

  const handleBarcodeScanned = result => {
    if (scanned || !result?.data) return;
    const value = String(result.data).trim();
    const validationError = validateBarcode(value);
    if (validationError && !/^[A-Za-z]/.test(value)) {
      setError(validationError);
      return;
    }
    setDetected(value);
    setScanned(true);
    setError('');
    if (Platform.OS !== 'web') Vibration.vibrate(80);
  };

  const confirm = () => {
    const value = currentValue.trim();
    const validationError = validateBarcode(value);
    if (manualOpen && validationError) {
      setError(validationError);
      return;
    }
    onComplete?.({ingredientsImage, barcode: value});
  };

  const skip = () => onComplete?.({ingredientsImage, barcode: ''});

  if (!permission || !permission.granted) {
    const permanentlyDenied = permission?.canAskAgain === false;
    return (
      <SafeAreaView style={styles.barcodeScreen}>
        <View style={styles.barcodePermission}>
          <TouchableOpacity onPress={onBack} style={styles.iconButton}><Ionicons name="arrow-back" size={25} color={colors.textDark} /></TouchableOpacity>
          <Ionicons name="barcode-outline" size={58} color={colors.primary} />
          <Text style={styles.barcodeTitle}>Scan Barcode</Text>
          <Text style={styles.barcodeSubtitle}>Use your camera to scan the product barcode, or enter it manually.</Text>
          {Platform.OS !== 'web' && permission ? <TouchableOpacity style={styles.barcodePrimaryButton} onPress={permanentlyDenied ? Linking.openSettings : requestPermission}><Text style={styles.barcodePrimaryText}>{permanentlyDenied ? 'Open Settings' : 'Allow Camera'}</Text></TouchableOpacity> : null}
          <TouchableOpacity style={styles.barcodeOutlineButton} onPress={() => setManualOpen(true)}><Text style={styles.barcodeOutlineText}>Enter Manually</Text></TouchableOpacity>
          <TouchableOpacity style={styles.barcodeSkipButton} onPress={skip}><Text style={styles.barcodeSkipText}>Skip Barcode</Text></TouchableOpacity>
          {manualOpen ? <ManualEntry value={manualValue} onChange={setManualValue} error={currentError} onConfirm={confirm} /> : null}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.barcodeScreen}>
      <CameraView
        style={styles.camera}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{barcodeTypes: BARCODE_TYPES}}
        onBarcodeScanned={scanned || manualOpen ? undefined : handleBarcodeScanned}>
        <KeyboardAvoidingView style={styles.barcodeOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.barcodeHeader}>
            <TouchableOpacity onPress={onBack} style={styles.darkButton}><Ionicons name="arrow-back" size={24} color={colors.white} /></TouchableOpacity>
            <Text style={styles.barcodeHeaderTitle}>Scan Barcode</Text>
            <TouchableOpacity onPress={() => setTorch(value => !value)} style={styles.darkButton}><Ionicons name={torch ? 'flash' : 'flash-outline'} size={22} color={colors.white} /></TouchableOpacity>
          </View>

          <View style={styles.barcodeFrame}><Animated.View style={[styles.barcodeLine, {transform: [{translateY: scanLinePosition}]}]} /></View>
          <View style={styles.barcodeBottom}>
            {scanned && !manualOpen ? <View style={styles.barcodeSuccess}><Ionicons name="checkmark-circle" size={20} color="#15803D" /><View style={{flex: 1}}><Text style={styles.barcodeSuccessTitle}>Barcode detected successfully.</Text><Text style={styles.barcodeValue}>{detected}</Text></View></View> : <Text style={styles.barcodeInstruction}>Position the product barcode inside the frame.</Text>}
            {error ? <Text style={styles.barcodeError}>{error}</Text> : null}
            {manualOpen ? <ManualEntry value={manualValue} onChange={setManualValue} error={currentError} onConfirm={confirm} /> : scanned ? <><TouchableOpacity style={styles.barcodePrimaryButton} onPress={confirm}><Text style={styles.barcodePrimaryText}>Confirm Barcode</Text></TouchableOpacity><TouchableOpacity style={styles.barcodeOutlineButton} onPress={() => {setScanned(false); setDetected(''); setError('');}}><Text style={styles.barcodeOutlineText}>Scan Again</Text></TouchableOpacity></> : <><TouchableOpacity style={styles.barcodeOutlineButton} onPress={() => setManualOpen(true)}><Text style={styles.barcodeOutlineText}>Enter Manually</Text></TouchableOpacity><TouchableOpacity style={styles.barcodeSkipButton} onPress={skip}><Text style={styles.barcodeSkipText}>Skip Barcode</Text></TouchableOpacity></>}
          </View>
        </KeyboardAvoidingView>
      </CameraView>
    </View>
  );
}

function ManualEntry({value, onChange, error, onConfirm}) {
  return <View style={styles.manualEntry}><TextInput value={value} onChangeText={onChange} keyboardType="number-pad" inputMode="numeric" maxLength={14} placeholder="Enter barcode number" placeholderTextColor="#9A97B2" style={styles.manualInput} /><Text style={styles.barcodeError}>{error || ' '}</Text><TouchableOpacity style={[styles.barcodePrimaryButton, Boolean(error) && {opacity: 0.45}]} disabled={Boolean(error)} onPress={onConfirm}><Text style={styles.barcodePrimaryText}>Continue</Text></TouchableOpacity></View>;
}
