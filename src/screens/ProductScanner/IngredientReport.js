import React, {useEffect, useState} from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {SafeAreaView} from 'react-native-safe-area-context';
import PrimaryButton from '../../components/PrimaryButton';
import ScoreRing from '../../components/ScoreRing';
import {saveProductRequest} from '../../services/api';
import {
  analyzeProductPhotos,
  confirmScannedIngredients,
} from '../../services/ingredientAnalysis';
import {colors} from '../../components/theme/colors';
import styles from './ProductScanner.styles';

function getScoreTheme(score100, verdict) {
  if (score100 >= 80 || verdict === 'EXCELLENT') {
    return {ringColor: '#0EA47A'};
  }
  if (score100 >= 60 || verdict === 'GOOD') {
    return {ringColor: '#0CC291'};
  }
  if (score100 >= 45 || verdict === 'FAIR') {
    return {ringColor: '#12B886'};
  }
  return {ringColor: '#12B886'};
}

export default function IngredientReport({
  photos,
  initialReport = null,
  userData = {},
  authToken,
  onRetake,
  onBack,
  onNewScan,
}) {
  const [report, setReport] = useState(initialReport);
  const [editableIngredients, setEditableIngredients] = useState(
    () =>
      initialReport?.scan?.extracted_ingredients
        ?.map(i => i.raw_name)
        .join(', ') || ''
  );
  const [verifying, setVerifying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [newScanOpen, setNewScanOpen] = useState(false);

  useEffect(() => {
    if (initialReport) {
      return undefined;
    }
    let active = true;
    analyzeProductPhotos(photos, {
      skinType: userData.skinType,
      routine: userData.routine,
      sunExposure: userData.sunExposure,
      age: userData.age,
      token: authToken,
    }).then(data => {
      if (!active) return;
      setReport(data);
      if (data?.scan?.extracted_ingredients?.length) {
        setEditableIngredients(
          data.scan.extracted_ingredients.map(i => i.raw_name).join(', ')
        );
      }
    });
    return () => {
      active = false;
    };
  }, [photos, initialReport, userData, authToken]);

  if (!report) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Preparing your report…</Text>
      </View>
    );
  }

  const handleConfirmIngredients = async () => {
    if (!editableIngredients.trim()) {
      Alert.alert('Ingredients needed', 'Please enter or confirm the ingredient list.');
      return;
    }
    setVerifying(true);
    try {
      const verifiedReport = await confirmScannedIngredients({
        scanId: report.scan?.id,
        ingredientList: editableIngredients,
        brand: report.brand,
        productName: report.productName,
        category: report.category,
        userData,
        token: authToken,
        photos,
      });
      setReport(verifiedReport);
    } catch (err) {
      Alert.alert('Verification failed', err?.message || 'Could not analyze ingredients.');
    } finally {
      setVerifying(false);
    }
  };

  const handleSaveProduct = async () => {
    const productId = report.product?.id;
    if (!authToken || !productId || saving) {
      Alert.alert('Sign in required', 'Sign in to save products to your collection.');
      return;
    }
    setSaving(true);
    try {
      await saveProductRequest(authToken, productId);
      setSaved(true);
    } catch (err) {
      Alert.alert('Save failed', err?.message || 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const goodIngredients = report.beneficialIngredients || [];
  const badIngredients = report.cautionIngredients || [];
  const rating10 = report.analysis?.rating;
  const rating100 =
    report.analysis?.rating_out_of_100 ??
    (rating10 != null ? Math.round(rating10 * 10) : null);
  const verdict = report.analysis?.verdict || 'GOOD';
  const scoreTheme = getScoreTheme(rating100 ?? 63, verdict);
  const skinLabels = {
    normal: 'Normal',
    dry: 'Dry',
    oily: 'Oily',
    combination: 'Combination',
    sensitive: 'Sensitive',
    acne_prone: 'Acne-prone',
  };
  const suitableSkinTypes =
    report.suitable_skin_types ||
    Object.entries(report.skin_compatibility || {})
      .filter(([, val]) => String(val).toLowerCase().includes('suitable'))
      .map(([key]) => skinLabels[key] || key);
  const cautionSkinTypes =
    report.caution_skin_types ||
    Object.entries(report.skin_compatibility || {})
      .filter(([, val]) => !String(val).toLowerCase().includes('suitable'))
      .map(([key]) => skinLabels[key] || key);
  return (
    <SafeAreaView style={styles.reportScreen}>
      <ScrollView
        contentContainerStyle={styles.report}
        showsVerticalScrollIndicator={false}>
        {/* Top Bar */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.iconButton}>
            <Ionicons name="arrow-back" size={24} color={colors.textDark} />
          </TouchableOpacity>
          <View style={{alignItems: 'center'}}>
            <Text style={styles.brand}>GlowMate</Text>
            <Text style={styles.reportEyebrow}>PRODUCT RESULT</Text>
          </View>
          {report.product?.id ? (
            <TouchableOpacity onPress={handleSaveProduct} style={styles.iconButton}>
              <Ionicons
                name={saved ? 'bookmark' : 'bookmark-outline'}
                size={23}
                color={colors.primary}
              />
            </TouchableOpacity>
          ) : (
            <View style={styles.iconButton} />
          )}
        </View>

        {/* 1. TOP: Product Card with Image + Title + Score Ring */}
        <View style={styles.productResultCard}>
          {report.productImage ? (
            <Image
              source={{uri: report.productImage}}
              style={styles.productThumb}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.productThumbPlaceholder}>
              <Ionicons name="flask-outline" size={26} color="#0E8F69" />
              <Text style={styles.productThumbText}>SKIN{'\n'}CARE</Text>
            </View>
          )}

          <View style={{flex: 1, paddingHorizontal: 12}}>
            {report.brand ? <Text style={styles.reportBrandName} numberOfLines={1}>{report.brand}</Text> : null}
            <Text style={styles.productResultName} numberOfLines={3}>
              {report.productName || 'Scanned Product'}
            </Text>
            <Text style={styles.productResultMeta}>
              {report.category || 'Skincare'} • Overall product rating
            </Text>
            {(report.barcode || report.scan?.barcode) ? (
              <Text style={styles.productResultSubMeta}>
                Barcode: {report.barcode || report.scan.barcode}
              </Text>
            ) : null}
          </View>

          {rating100 != null ? (
            <ScoreRing
              percentage={rating100}
              verdict={verdict}
              fillColor={scoreTheme.ringColor}
            />
          ) : null}
        </View>

        {/* Interactive Confirmation Box (if OCR needs confirmation / back label) */}
        {report.needsBackLabel || report.unclearImage || report.needsVerification ? (
          <View style={styles.verifyBox}>
            <Text style={styles.verifyTitle}>
              {report.needsBackLabel
                ? 'Back Label Required'
                : report.unclearImage
                  ? 'Confirm Ingredients'
                  : 'Verify Extracted Ingredients'}
            </Text>
            <Text style={styles.verifySubtext}>{report.summary}</Text>
            <TextInput
              multiline
              value={editableIngredients}
              onChangeText={setEditableIngredients}
              placeholder="Paste or confirm comma-separated ingredients (e.g. Aqua, Glycerin, Niacinamide, Parfum)"
              placeholderTextColor={colors.textMuted}
              style={styles.verifyInput}
            />
            <View style={{marginTop: 12, gap: 10}}>
              <PrimaryButton
                label={verifying ? 'Analyzing…' : 'Confirm & Analyze'}
                onPress={handleConfirmIngredients}
                showIcon={false}
              />
              {onRetake ? (
                <TouchableOpacity onPress={onRetake} style={styles.outlineButton}>
                  <Text style={styles.outlineLabel}>Retake Photos</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* 2. BELOW PRODUCT: Detailed Skin-Type Summary Section */}
        <View style={styles.summarySectionCard}>
          <Text style={styles.summarySectionTitle}>Summary • Who can use this</Text>
          <Text style={styles.summaryText}>{report.summary}</Text>

          {suitableSkinTypes.length > 0 ? (
            <View style={{marginTop: 12}}>
              <Text style={styles.skinGroupLabel}>Recommended for</Text>
              <View style={styles.skinPillRow}>
                {suitableSkinTypes.map(label => (
                  <View key={label} style={styles.skinSuitablePill}>
                    <Text style={styles.skinSuitableText}>✓ {label}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {cautionSkinTypes.length > 0 ? (
            <View style={{marginTop: 10}}>
              <Text style={styles.skinGroupLabel}>Use with caution</Text>
              <View style={styles.skinPillRow}>
                {cautionSkinTypes.map(label => (
                  <View key={label} style={styles.skinCautionPill}>
                    <Text style={styles.skinCautionText}>! {label}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>

        {/* 3. GOOD INGREDIENTS */}
        <View style={styles.goodBox}>
          <View style={styles.groupHeaderRow}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <Ionicons name="checkmark" size={20} color="#0E8F69" />
              <Text style={styles.goodBoxTitle}>Good ingredients</Text>
            </View>
            <View style={styles.goodCountPill}>
              <Text style={styles.goodCountText}>
                {goodIngredients.length} found
              </Text>
            </View>
          </View>
          <Text style={styles.groupSubtitle}>
            Ingredients that may benefit your skin
          </Text>

          {goodIngredients.length ? (
            <View style={{gap: 10, marginTop: 10}}>
              {goodIngredients.map((item, index) => (
                <View key={item.id || item.ingredient_id || `${item.name}-${index}`} style={styles.ingredientSubCard}>
                  <View style={styles.goodDot} />
                  <View style={{flex: 1}}>
                    <Text style={styles.ingredientName}>{item.name}</Text>
                    <Text style={styles.ingredientDescription}>
                      {item.description}
                    </Text>
                  </View>
                  {item.tag ? (
                    <View style={styles.goodTagPill}>
                      <Text style={styles.goodTagText}>{item.tag}</Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptySectionText}>
              No specific beneficial ingredients identified yet.
            </Text>
          )}
        </View>

        {/* 4. INGREDIENTS TO REVIEW */}
        <View style={styles.badBox}>
          <View style={styles.groupHeaderRow}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <Text style={styles.badExclamation}>!</Text>
              <Text style={styles.badBoxTitle}>Ingredients to review</Text>
            </View>
            <View style={styles.badCountPill}>
              <Text style={styles.badCountText}>
                {badIngredients.length} to review
              </Text>
            </View>
          </View>
          <Text style={styles.groupSubtitle}>
            Potential irritants or ingredients to check
          </Text>

          {badIngredients.length ? (
            <View style={{gap: 10, marginTop: 10}}>
              {badIngredients.map((item, index) => (
                <View key={item.id || item.ingredient_id || `${item.name}-${index}`} style={styles.ingredientSubCard}>
                  <View style={styles.badDot} />
                  <View style={{flex: 1}}>
                    <Text style={styles.ingredientName}>{item.name}</Text>
                    <Text style={styles.ingredientDescription}>
                      {item.description}
                    </Text>
                  </View>
                  <View style={styles.badTagPill}>
                    <Text style={styles.badTagText}>{item.tag || 'CAUTION'}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptySectionText}>
              No common irritants or allergens flagged in this formula.
            </Text>
          )}
        </View>

        {/* Disclaimer */}
        {authToken ? (
          <TouchableOpacity style={styles.newScanButton} onPress={() => setNewScanOpen(true)}>
            <Ionicons name="scan-outline" size={21} color={colors.white} />
            <Text style={styles.newScanLabel}>New Scan</Text>
          </TouchableOpacity>
        ) : null}
        <Text style={styles.disclaimerFooter}>
          {report.disclaimer ||
            'Ingredient concerns depend on concentration, formulation and individual skin sensitivity.'}
        </Text>
      </ScrollView>
      <Modal visible={newScanOpen} transparent animationType="slide" onRequestClose={() => setNewScanOpen(false)}>
        <View style={styles.sheetBackdrop}>
          <View style={styles.scanSheet}>
            <Text style={styles.scanSheetTitle}>Start a new scan</Text>
            <Text style={styles.scanSheetText}>Your previous report will stay in Scan History.</Text>
            <TouchableOpacity style={styles.scanSheetOption} onPress={() => { setNewScanOpen(false); onNewScan?.('camera'); }}>
              <Ionicons name="camera-outline" size={23} color={colors.primary} /><Text style={styles.scanSheetOptionText}>Scan with Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.scanSheetOption} onPress={() => { setNewScanOpen(false); onNewScan?.('gallery'); }}>
              <Ionicons name="images-outline" size={23} color={colors.primary} /><Text style={styles.scanSheetOptionText}>Upload from Gallery</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.scanCancel} onPress={() => setNewScanOpen(false)}><Text style={styles.scanCancelText}>Cancel</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
