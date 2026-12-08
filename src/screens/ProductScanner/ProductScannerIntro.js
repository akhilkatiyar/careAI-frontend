import React, {useCallback, useEffect, useState} from 'react';
import {Alert, ActivityIndicator, Image, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors} from '../../components/theme/colors';
import {deleteScanHistoryItem, fetchScanHistory} from '../../services/api';
import personalCareHero from '../../assets/images/personal-care-hero.png';
import styles from './ProductScanner.styles';

function formatScanDate(isoString) {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
  } catch {
    return '';
  }
}

const insights = [
  {icon: 'flask-outline', title: 'Ingredient Intelligence', text: 'Understand what goes into your products.'},
  {icon: 'shield-checkmark-outline', title: 'Care with Confidence', text: 'Discover ingredients worth reviewing.'},
  {icon: 'finger-print-outline', title: 'Personalized Insights', text: 'Understand product suitability.'},
];

export default function ProductScannerIntro({authToken, historyRefreshKey = 0, onScan, onScanBarcode, onOpenHistoryItem, onShowAllHistory, onHistoryChanged}) {
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(Boolean(authToken));

  const loadHistory = useCallback(async () => {
    if (!authToken) return;
    setLoadingHistory(true);
    try {
      const data = await fetchScanHistory(authToken);
      setHistory(data?.results || []);
    } catch (err) {
      console.warn('Could not load scan history:', err?.message);
    } finally {
      setLoadingHistory(false);
    }
  }, [authToken]);

  useEffect(() => {
    const timer = setTimeout(() => loadHistory(), 0);
    return () => clearTimeout(timer);
  }, [loadHistory, historyRefreshKey]);

  const handleDelete = async scanId => {
    if (!authToken) return;
    try {
      await deleteScanHistoryItem(authToken, scanId);
      setHistory(previous => previous.filter(item => item.id !== scanId));
      onHistoryChanged?.();
    } catch (err) {
      Alert.alert('Could not delete scan', err?.message || 'Please try again.');
    }
  };

  const recentHistory = [...history].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0, 2);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.dashboardShell}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.brand}>Glow<Text style={styles.brandAccent}>Mate</Text></Text>
          </View>

          <Text style={styles.eyebrow}>YOUR PERSONAL CARE COMPANION</Text>
          <Text style={styles.title}>Know what goes into your care.</Text>
          <Text style={styles.subtitle}>From skincare to everyday essentials, discover what&apos;s inside your products and make more informed personal care choices.</Text>

          <View style={styles.heroBanner}>
            <View style={styles.heroCopy}>
              <Text style={styles.heroTitle}>Scan. Discover.{'\n'}Understand.</Text>
              <Text style={styles.heroDescription}>Explore ingredients and get personalized product insights.</Text>
              <View style={styles.heroLabel}><Ionicons name="sparkles-outline" size={14} color={colors.primary} /><Text style={styles.heroLabelText}>Decode Your Products</Text></View>
            </View>
            <View style={styles.heroIllustration}><Image source={personalCareHero} style={styles.heroImage} resizeMode="contain" /></View>
          </View>

          <TouchableOpacity style={styles.scanButton} onPress={() => onScan?.()} activeOpacity={0.85}>
            <Ionicons name="scan-outline" size={21} color={colors.white} /><Text style={styles.scanButtonText}>Scan a Product</Text><Ionicons name="arrow-forward" size={19} color={colors.white} />
          </TouchableOpacity>

          <View style={styles.actionRow}>
            <ActionCard icon="barcode-outline" title="Scan Barcode" subtitle="Identify your product" onPress={onScanBarcode || onScan} />
            <ActionCard icon="images-outline" title="Upload Photo" subtitle="Choose from gallery" onPress={() => onScan?.('gallery')} />
          </View>

          <View style={styles.sectionHeaderBlock}><Text style={styles.sectionTitle}>Beyond the Label</Text><Text style={styles.sectionSubtitle}>Discover more than what meets the eye.</Text></View>
          <View style={styles.insightsList}>{insights.map(item => <View key={item.title} style={styles.insightCard}><View style={styles.insightIcon}><Ionicons name={item.icon} size={19} color={colors.primary} /></View><View style={styles.insightCopy}><Text style={styles.insightTitle}>{item.title}</Text><Text style={styles.insightText}>{item.text}</Text></View></View>)}</View>

          <View style={styles.recentHeader}><Text style={styles.sectionTitle}>Recent Scans</Text>{history.length > 0 ? <TouchableOpacity onPress={onShowAllHistory} hitSlop={8} style={styles.showAllLink}><Text style={styles.showAllLinkText}>Show All</Text><Ionicons name="chevron-forward" size={16} color={colors.primary} /></TouchableOpacity> : null}</View>
          {loadingHistory ? <ActivityIndicator size="small" color={colors.primary} style={styles.historyLoader} /> : recentHistory.length === 0 ? <View style={styles.emptyHistory}><Ionicons name="time-outline" size={25} color={colors.primary} /><Text style={styles.emptyHistoryTitle}>Every scan brings new insights.</Text><Text style={styles.emptyHistoryText}>Scan your first product to begin exploring what&apos;s inside.</Text></View> : <View style={styles.historyList}>{recentHistory.map(item => <HistoryCard key={item.id} item={item} onOpen={onOpenHistoryItem} onDelete={handleDelete} />)}</View>}
        </ScrollView>

      </View>
    </SafeAreaView>
  );
}

function ActionCard({icon, title, subtitle, onPress}) {
  return <TouchableOpacity style={styles.actionCard} onPress={onPress} activeOpacity={0.85}><Ionicons name={icon} size={24} color={colors.primary} /><Text style={styles.actionTitle}>{title}</Text><Text style={styles.actionSubtitle}>{subtitle}</Text></TouchableOpacity>;
}

function HistoryCard({item, onOpen, onDelete}) {
  return <TouchableOpacity activeOpacity={0.85} onPress={() => onOpen?.(item)} style={styles.historyCard}>
    {item.ingredients_image_url ? <Image source={{uri: item.ingredients_image_url}} style={styles.historyImage} resizeMode="cover" /> : <View style={styles.historyImagePlaceholder}><Ionicons name="flask-outline" size={22} color={colors.primary} /></View>}
    <View style={styles.historyCopy}>{item.extracted_brand ? <Text style={styles.historyBrand} numberOfLines={1}>{item.extracted_brand}</Text> : null}<Text style={styles.historyProduct} numberOfLines={1}>{item.extracted_product_name || 'Scanned Product'}</Text><Text style={styles.historyMeta} numberOfLines={1}>{item.extracted_category || 'Personal care'} • {formatScanDate(item.created_at)}</Text><Text style={styles.historyRating}>{item.rating_out_of_100 != null ? `${item.rating_out_of_100}% • ${item.verdict || 'REVIEW'}` : 'Tap to confirm ingredients'}</Text></View>
    <TouchableOpacity onPress={() => Alert.alert('Delete scan?', 'This removes the scan from your history.', [{text: 'Cancel', style: 'cancel'}, {text: 'Delete', style: 'destructive', onPress: () => onDelete?.(item.id)}])} hitSlop={10} style={styles.deleteButton} accessibilityLabel="Delete scan"><Ionicons name="trash-outline" size={18} color={colors.textMuted} /></TouchableOpacity>
  </TouchableOpacity>;
}

