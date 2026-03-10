import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  StyleSheet, Image, RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Product, productsApi } from '../../services/api';
import { useCart } from '../../hooks/useCart';
import { Colors, Shadow } from '../../constants/theme';
import { EmptyState, StatusChip } from '../../components/UI';

export default function ProductsScreen() {
  const router = useRouter();
  const { addItem } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [addingId, setAddingId] = useState<number | null>(null);

  const load = useCallback(async (q?: string) => {
    try {
      const data = await productsApi.list(q);
      setProducts(data);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Could not load products');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, []);

  const onSearch = (text: string) => {
    setSearch(text);
    load(text || undefined);
  };

  const handleAdd = async (product: Product) => {
    if (product.inventory === 0) return;
    setAddingId(product.id);
    try {
      await addItem(product.id);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setAddingId(null);
    }
  };

  const renderItem = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.88}
      onPress={() => router.push(`/product/${item.id}`)}
    >
      {/* Image */}
      <View style={styles.imgBox}>
        {item.image_url ? (
          <Image source={{ uri: item.image_url }} style={styles.img} resizeMode="cover" />
        ) : (
          <View style={styles.imgPlaceholder}>
            <Text style={styles.imgPlaceholderText}>📦</Text>
          </View>
        )}
        {item.inventory < 10 && item.inventory > 0 && (
          <View style={styles.lowStockBadge}>
            <Text style={styles.lowStockText}>Low</Text>
          </View>
        )}
        {item.inventory === 0 && (
          <View style={[styles.lowStockBadge, { backgroundColor: Colors.danger }]}>
            <Text style={styles.lowStockText}>Out</Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
        <Text style={styles.price}>Rs. {item.price.toFixed(2)}</Text>
        <Text style={styles.stock}>Stock: {item.inventory}</Text>
        {item.expected_weight_g && (
          <Text style={styles.weight}>{item.expected_weight_g}g</Text>
        )}
      </View>

      {/* Add button */}
      <TouchableOpacity
        style={[
          styles.addBtn,
          item.inventory === 0 && styles.addBtnDisabled,
        ]}
        onPress={() => handleAdd(item)}
        disabled={item.inventory === 0 || addingId === item.id}
      >
        {addingId === item.id ? (
          <ActivityIndicator size="small" color={Colors.white} />
        ) : (
          <Ionicons name="add" size={22} color={Colors.white} />
        )}
      </TouchableOpacity>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading products...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={Colors.gray} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search products or barcode..."
          placeholderTextColor={Colors.gray}
          value={search}
          onChangeText={onSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => onSearch('')}>
            <Ionicons name="close-circle" size={18} color={Colors.gray} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={products}
        keyExtractor={(i) => String(i.id)}
        renderItem={renderItem}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(search || undefined); }}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="🔍"
            title="No products found"
            subtitle={search ? `No results for "${search}"` : 'Add products via the admin panel'}
          />
        }
      />
    </View>
  );
}

const CARD_WIDTH = '48%';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 12, color: Colors.gray, fontSize: 14 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.card,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: Colors.dark },
  list: { paddingHorizontal: 10, paddingBottom: 20 },
  row: { justifyContent: 'space-between', marginBottom: 10 },
  card: {
    width: CARD_WIDTH,
    backgroundColor: Colors.white,
    borderRadius: 14,
    overflow: 'hidden',
    ...Shadow.card,
  },
  imgBox: { position: 'relative', height: 130, backgroundColor: Colors.lightGray },
  img: { width: '100%', height: '100%' },
  imgPlaceholder: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  imgPlaceholderText: { fontSize: 40 },
  lowStockBadge: {
    position: 'absolute', top: 6, right: 6,
    backgroundColor: Colors.warning, borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  lowStockText: { color: Colors.white, fontSize: 10, fontWeight: '700' },
  info: { padding: 10, paddingBottom: 4 },
  name: { fontSize: 13, fontWeight: '600', color: Colors.dark, marginBottom: 3 },
  price: { fontSize: 15, fontWeight: '700', color: Colors.primary, marginBottom: 2 },
  stock: { fontSize: 11, color: Colors.gray },
  weight: { fontSize: 11, color: Colors.gray },
  addBtn: {
    margin: 8,
    marginTop: 6,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  addBtnDisabled: { backgroundColor: Colors.gray },
});
