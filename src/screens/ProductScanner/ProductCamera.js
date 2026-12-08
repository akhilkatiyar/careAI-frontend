import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Linking, Platform, Text, TouchableOpacity, View} from 'react-native';
import {CameraView, useCameraPermissions} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../../components/theme/colors';
import {validateCapturedImage} from '../../services/cameraValidation';
import styles from './ProductScanner.styles';

function pickWebImageFile() {
  return new Promise(resolve => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const uri = URL.createObjectURL(file);
      const probe = new window.Image();
      probe.onload = () => {
        resolve({
          uri,
          file,
          name: file.name,
          width: probe.naturalWidth || 640,
          height: probe.naturalHeight || 640,
        });
      };
      probe.onerror = () => {
        resolve({uri, file, name: file.name, width: 640, height: 640});
      };
      probe.src = uri;
    };
    input.click();
  });
}

export default function ProductCamera({
  initialStep = 'ingredients',
  initialPhotos = {},
  initialSource = 'camera',
  onBack,
  onCaptured,
}) {
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [cameraReady, setCameraReady] = useState(false);
  const [torch, setTorch] = useState(false);
  const [error, setError] = useState(null);

  const [step, setStep] = useState(initialStep);
  const [ingredientsImage, setIngredientsImage] = useState(
    initialPhotos.ingredientsImage || null
  );
  const [barcodeImage, setBarcodeImage] = useState(
    initialPhotos.barcodeImage || null
  );
  const isIngredientsStep = step === 'ingredients';

  const handlePhotoSelected = useCallback(image => {
    const finalValidation = validateCapturedImage(image);
    if (!finalValidation.valid) {
      setError(finalValidation.message);
      return;
    }
    setError(null);

    if (isIngredientsStep) {
      setIngredientsImage(image);
      onCaptured({ingredientsImage: image, barcodeImage: barcodeImage || null, barcode: ''});
      return;
    }

    setBarcodeImage(image);
    onCaptured({
      ingredientsImage,
      barcodeImage: image,
    });
  }, [barcodeImage, ingredientsImage, isIngredientsStep, onCaptured]);

  const pickGalleryImage = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return;
    handlePhotoSelected(result.assets[0]);
  }, [handlePhotoSelected]);

  useEffect(() => {
    if (initialSource === 'gallery' && isIngredientsStep) {
      const timer = setTimeout(() => pickGalleryImage(), 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [initialSource, isIngredientsStep]);
  const handleSkipBarcode = () => {
    if (!ingredientsImage) return;
    onCaptured({
      ingredientsImage,
      barcodeImage: null,
    });
  };

  const capture = async () => {
    if (!cameraReady || !cameraRef.current) return;
    setError(null);
    const image = await cameraRef.current.takePictureAsync({
      quality: 0.85,
      skipProcessing: false,
    });
    handlePhotoSelected(image);
  };

  const handleWebUpload = async () => {
    const image = await pickWebImageFile();
    if (image) {
      handlePhotoSelected(image);
    }
  };

  const handleBackPress = () => {
    if (step === 'barcode' && !initialPhotos.barcodeImage && initialStep === 'ingredients') {
      setStep('ingredients');
      setError(null);
      return;
    }
    onBack?.();
  };

  const stepHeader = isIngredientsStep
    ? 'STEP 1 OF 2 • PRODUCT INGREDIENTS'
    : 'STEP 2 OF 2 • BARCODE (OPTIONAL)';

  const stepPrompt = isIngredientsStep
    ? 'Click the product ingredients label'
    : 'Click the barcode, or skip to continue';

  if (!permission || !permission.granted) {
    const permanentlyDenied = permission && permission.canAskAgain === false;
    return (
      <View style={styles.permission}>
        <Ionicons name="camera-outline" size={54} color={colors.primary} />
        <Text style={[styles.eyebrow, {marginTop: 16}]}>{stepHeader}</Text>
        <Text style={styles.permissionTitle}>{stepPrompt}</Text>
        <Text style={styles.permissionText}>
          {Platform.OS === 'web'
            ? 'Allow camera access or upload a photo file from your computer.'
            : permanentlyDenied
              ? 'Camera access is turned off. Open Settings to allow GlowMate to scan labels.'
              : 'Allow camera access to capture product photos.'}
        </Text>

        {Platform.OS === 'web' ? (
          <View style={{gap: 12, width: '100%', maxWidth: 280}}>
            <PrimaryPermissionButton
              label={
                isIngredientsStep
                  ? 'Upload Ingredients Photo'
                  : 'Upload Barcode Photo'
              }
              onPress={handleWebUpload}
            />
            {!isIngredientsStep && ingredientsImage ? (
              <TouchableOpacity onPress={handleSkipBarcode} style={styles.outlineButton}>
                <Text style={styles.outlineLabel}>Skip Barcode & Continue</Text>
              </TouchableOpacity>
            ) : null}
            {permission && !permission.granted ? (
              <TouchableOpacity onPress={requestPermission} style={styles.outlineButton}>
                <Text style={styles.outlineLabel}>Use Webcam Instead</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          <View style={{gap: 12, width: '100%', maxWidth: 260, alignItems: 'center'}}>
            <PrimaryPermissionButton label="Upload from Gallery" onPress={pickGalleryImage} />
            {permission ? (
              <PrimaryPermissionButton
                label={permanentlyDenied ? 'Open Settings' : 'Allow Camera'}
                onPress={permanentlyDenied ? Linking.openSettings : requestPermission}
              />
            ) : null}
            {!isIngredientsStep && ingredientsImage ? (
              <TouchableOpacity
                onPress={handleSkipBarcode}
                style={[styles.outlineButton, {width: '100%'}]}>
                <Text style={styles.outlineLabel}>Skip Barcode & Continue</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}

        {error ? (
          <Text style={{marginTop: 14, color: '#C63D3D', fontWeight: '600'}}>
            {error}
          </Text>
        ) : null}

        <TouchableOpacity onPress={handleBackPress} style={{marginTop: 18}}>
          <Text style={{color: colors.primary, fontWeight: '700'}}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.cameraScreen}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing="back"
        enableTorch={torch}
        autofocus="on"
        onCameraReady={() => setCameraReady(true)}>
        <View style={styles.cameraTop}>
          <TouchableOpacity onPress={handleBackPress} style={styles.darkButton}>
            <Ionicons name="arrow-back" size={24} color={colors.white} />
          </TouchableOpacity>

          <View
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 20,
              backgroundColor: 'rgba(20,18,58,0.75)',
              justifyContent: 'center',
            }}>
            <Text style={{color: colors.white, fontSize: 12, fontWeight: '800'}}>
              {stepHeader}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setTorch(value => !value)}
            style={styles.darkButton}>
            <Ionicons
              name={torch ? 'flash' : 'flash-outline'}
              size={22}
              color={colors.white}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.frame}>
          <View style={[styles.frameCorner, styles.tl]} />
          <View style={[styles.frameCorner, styles.tr]} />
          <View style={[styles.frameCorner, styles.bl]} />
          <View style={[styles.frameCorner, styles.br]} />
        </View>

        <View style={styles.cameraBottom}>
          <Text style={styles.instructionText}>
            {isIngredientsStep
              ? 'Place the ingredients list inside the frame'
              : 'Place the barcode inside the frame (optional)'}
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
              flexWrap: 'wrap',
            }}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Capture product photo"
              onPress={capture}
              style={styles.capture}
            />

            {Platform.OS === 'web' ? (
              <TouchableOpacity
                onPress={handleWebUpload}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 24,
                  backgroundColor: 'rgba(255,255,255,0.9)',
                }}>
                <Text style={{color: colors.textDark, fontWeight: '700', fontSize: 13}}>
                  Upload File
                </Text>
              </TouchableOpacity>
            ) : null}
            {Platform.OS !== 'web' ? (
              <TouchableOpacity onPress={pickGalleryImage} style={{paddingHorizontal: 16, paddingVertical: 12, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.9)'}}>
                <Text style={{color: colors.textDark, fontWeight: '700', fontSize: 13}}>Upload from Gallery</Text>
              </TouchableOpacity>
            ) : null}

            {!isIngredientsStep && ingredientsImage ? (
              <TouchableOpacity
                onPress={handleSkipBarcode}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  borderRadius: 24,
                  backgroundColor: colors.primary,
                }}>
                <Text style={{color: colors.white, fontWeight: '700', fontSize: 13}}>
                  Skip Barcode →
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </CameraView>
    </View>
  );
}

function PrimaryPermissionButton({label, onPress}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        height: 54,
        minWidth: 210,
        paddingHorizontal: 22,
        borderRadius: 27,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{color: colors.white, fontSize: 16, fontWeight: '700'}}>{label}</Text>
    </TouchableOpacity>
  );
}
