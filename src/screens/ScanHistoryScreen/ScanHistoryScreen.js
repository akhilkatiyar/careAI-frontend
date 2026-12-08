import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Alert, Image, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {SafeAreaView} from 'react-native-safe-area-context';
import {colors} from '../../components/theme/colors';
import {deleteScanHistoryItem, fetchScanHistory} from '../../services/api';
import styles from './ScanHistoryScreen.styles';

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'});
}

export default function ScanHistoryScreen({authToken, onBack, onOpenHistoryItem, onDeleted}) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(Boolean(authToken));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [oldestFirst, setOldestFirst] = useState(false);

  const load = useCallback(async (pull = false) => {
    if (!authToken) return;
    setError('');
    if (pull) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await fetchScanHistory(authToken, {all: true});
      setRecords(data?.results || []);
    } catch (err) {
      setError(err?.message || 'Could not load scan history.');
    } finally {
      if (pull) setRefreshing(false);
      else setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    const timer = setTimeout(() => load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const categories = useMemo(() => ['All', ...new Set(records.map(item => item.extracted_category).filter(Boolean))], [records]);
  const visibleRecords = useMemo(() => {
    const search = query.trim().toLowerCase();
    return [...records]
      .filter(item => category === 'All' || item.extracted_category === category)
      .filter(item => !search || `${item.extracted_brand || ''} ${item.extracted_product_name || ''}`.toLowerCase().includes(search))
      .sort((a, b) => {
        const delta = new Date(a.created_at || 0) - new Date(b.created_at || 0);
        return oldestFirst ? delta : -delta;
      });
  }, [records, query, category, oldestFirst]);

  const confirmDelete = item => Alert.alert('Delete scan?', 'This removes the scan from your history.', [
    {text: 'Cancel', style: 'cancel'},
    {text: 'Delete', style: 'destructive', onPress: async () => {
      try {
        await deleteScanHistoryItem(authToken, item.id);
        setRecords(prev => prev.filter(scan => scan.id !== item.id));
        onDeleted?.();
      } catch (err) {
        Alert.alert('Could not delete scan', err?.message || 'Please try again.');
      }
    }},
  ]);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.iconButton} onPress={onBack} accessibilityLabel="Go back"><Ionicons name="arrow-back" size={24} color={colors.textDark} /></TouchableOpacity>
          <Text style={styles.title}>Scan History</Text>
          <TouchableOpacity style={styles.iconButton} onPress={() => load(true)} accessibilityLabel="Refresh scan history"><Ionicons name="refresh-outline" size={22} color={colors.primary} /></TouchableOpacity>
        </View>
        <Text style={styles.count}>{records.length}</Text>
        <Text style={styles.countLabel}>scanned products</Text>
        <View style={styles.search}>
          <Ionicons name="search-outline" size={20} color={colors.textMuted} />
          <TextInput value={query} onChangeText={setQuery} placeholder="Search products or brands" placeholderTextColor={colors.textMuted} style={styles.searchInput} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {categories.map(item => <TouchableOpacity key={item} onPress={() => setCategory(item)} style={[styles.chip, category === item && styles.chipActive]}><Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text></TouchableOpacity>)}
        </ScrollView>
        <View style={styles.toolbar}><Text style={styles.toolbarText}>{visibleRecords.length} result{visibleRecords.length === 1 ? '' : 's'}</Text><TouchableOpacity style={styles.sortButton} onPress={() => setOldestFirst(value => !value)}><Ionicons name="swap-vertical-outline" size={17} color={colors.primary} /><Text style={styles.sortText}>{oldestFirst ? 'Oldest' : 'Newest'}</Text></TouchableOpacity></View>

        {loading ? <><View style={styles.skeleton} /><View style={styles.skeleton} /><View style={styles.skeleton} /></> : error ? <View style={styles.empty}><Ionicons name="cloud-offline-outline" size={30} color={colors.primary} /><Text style={styles.emptyTitle}>History unavailable</Text><Text style={styles.emptyText}>{error}</Text><TouchableOpacity style={styles.retry} onPress={() => load()}><Text style={styles.retryText}>Retry</Text></TouchableOpacity></View> : visibleRecords.length === 0 ? <View style={styles.empty}><Ionicons name="time-outline" size={30} color={colors.primary} /><Text style={styles.emptyTitle}>No scans found</Text><Text style={styles.emptyText}>{query || category !== 'All' ? 'Try another search or category.' : 'Your analyzed products will appear here.'}</Text></View> : visibleRecords.map(item => <TouchableOpacity key={item.id} style={styles.card} activeOpacity={0.85} onPress={() => onOpenHistoryItem?.(item)}>
          {item.ingredients_image_url ? <Image source={{uri: item.ingredients_image_url}} style={styles.image} resizeMode="cover" /> : <View style={styles.imagePlaceholder}><Ionicons name="flask-outline" size={23} color={colors.primary} /></View>}
          <View style={styles.cardBody}>{item.extracted_brand ? <Text style={styles.brand} numberOfLines={1}>{item.extracted_brand}</Text> : null}<Text style={styles.product} numberOfLines={2}>{item.extracted_product_name || 'Scanned Product'}</Text><Text style={styles.meta}>{item.extracted_category || 'Skincare'} • {formatDate(item.created_at)}</Text>{item.rating_out_of_100 != null ? <Text style={styles.rating}>{item.rating_out_of_100}% • {item.verdict || 'REVIEW'}</Text> : <Text style={[styles.rating, {color: colors.primary}]}>Tap to confirm ingredients</Text>}</View>
          <TouchableOpacity style={styles.iconButton} hitSlop={10} onPress={() => confirmDelete(item)} accessibilityLabel="Delete scan"><Ionicons name="trash-outline" size={18} color={colors.textMuted} /></TouchableOpacity>
        </TouchableOpacity>)}
      </ScrollView>
    </SafeAreaView>
  );
}
