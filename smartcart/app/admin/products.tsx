import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert,
  Modal, ScrollView, RefreshControl, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { adminApi, Product } from '../../services/api';
import { Colors, Shadow } from '../../constants/theme';
import { Button, Card, Input, StatusChip, EmptyState } from '../../components/UI';

const EMPTY_FORM = {
  name: '', price: '', inventory: '', class_id: '',
  expected_weight_g: '', barcode: '', image_url: '',
};

export default function AdminProductsScreen() {
  const { token } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!token) return;
    try {
      const res = await adminApi.getProducts(token);
      setProducts(res.products);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditProduct(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditProduct(p);
    setForm({
      name: p.name,
      price: String(p.price),
      inventory: String(p.inventory),
      class_id: String(p.class_id),
      expected_weight_g: p.expected_weight_g ? String(p.expected_weight_g) : '',
      barcode: p.barcode || '',
      image_url: p.image_url || '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.price) {
      Alert.alert('Validation', 'Name and price are required');
      return;
    }
    setSaving(true);
    try {
      const payload: Partial<Product> = {
        name: form.name,
        price: parseFloat(form.price),
        inventory: parseInt(form.inventory || '100'),
        class_id: parseInt(form.class_id || '0'),
        expected_weight_g: form.expected_weight_g ? parseFloat(form.expected_weight_g) : null,
        barcode: form.barcode || null,
        image_url: form.image_url || null,
      };

      if (editProduct) {
        await adminApi.updateProduct(token!, editProduct.id, payload);
      } else {
        await adminApi.addProduct(token!, payload);
      }

      setShowModal(false);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (p: Product) => {
    Alert.alert('Delete Product', `Delete "${p.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await adminApi.deleteProduct(token!, p.id);
            await load();
          } catch (e: any) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: Product }) => (
    <Card style={styles.productCard}>
      <View style={styles.productRow}>
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.productPrice}>Rs. {item.price.toFixed(2)}</Text>
          <View style={styles.productMeta}>
            <StatusChip
              label={`Stock: ${item.inventory}`}
              status={item.inventory === 0 ? 'error' : item.inventory < 10 ? 'warning' : 'success'}
            />
            {item.expected_weight_g && (
              <StatusChip label={`${item.expected_weight_g}g`} status="info" />
            )}
          </View>
        </View>
        <View style={styles.productActions}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.primaryLight }]}
            onPress={() => openEdit(item)}
          >
            <Ionicons name="pencil" size={16} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.dangerLight }]}
            onPress={() => handleDelete(item)}
          >
            <Ionicons name="trash" size={16} color={Colors.danger} />
          </TouchableOpacity>
        </View>
      </View>
      {item.barcode && (
        <Text style={styles.barcode}>📊 {item.barcode}</Text>
      )}
    </Card>
  );

  const f = (key: keyof typeof form) => ({
    value: form[key],
    onChangeText: (v: string) => setForm((prev) => ({ ...prev, [key]: v })),
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{products.length} Products</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Ionicons name="add" size={20} color={Colors.white} />
          <Text style={styles.addBtnText}>Add Product</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => String(p.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(); }}
              tintColor={Colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState icon="📦" title="No products" subtitle="Tap Add Product to get started" />
          }
        />
      )}

      {/* Add / Edit Modal */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editProduct ? 'Edit Product' : 'Add Product'}</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Ionicons name="close" size={26} color={Colors.dark} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
            <Input label="Product Name *" placeholder="e.g. Coca Cola 500ml" {...f('name')} />
            <Input label="Price (Rs.) *" placeholder="0.00" keyboardType="numeric" {...f('price')} />
            <Input label="Inventory" placeholder="100" keyboardType="numeric" {...f('inventory')} />
            <Input label="Class ID" placeholder="0" keyboardType="numeric" {...f('class_id')} />
            <Input label="Expected Weight (g)" placeholder="e.g. 500" keyboardType="numeric" {...f('expected_weight_g')} />
            <Input label="Barcode" placeholder="e.g. 1234567890123" {...f('barcode')} autoCapitalize="none" />
            <Input label="Image URL" placeholder="https://..." {...f('image_url')} autoCapitalize="none" />
          </ScrollView>
          <View style={styles.modalFooter}>
            <Button title="Cancel" variant="ghost" onPress={() => setShowModal(false)} style={{ flex: 1, marginRight: 8 }} />
            <Button title={editProduct ? 'Save Changes' : 'Add Product'} onPress={handleSave} loading={saving} style={{ flex: 1 }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 14, backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Colors.dark },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.primary, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  addBtnText: { color: Colors.white, fontWeight: '700', fontSize: 14 },
  list: { padding: 12, paddingBottom: 24 },
  productCard: { marginBottom: 10 },
  productRow: { flexDirection: 'row', justifyContent: 'space-between' },
  productInfo: { flex: 1 },
  productName: { fontSize: 15, fontWeight: '700', color: Colors.dark, marginBottom: 4 },
  productPrice: { fontSize: 14, fontWeight: '600', color: Colors.primary, marginBottom: 6 },
  productMeta: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  productActions: { flexDirection: 'column', gap: 8, marginLeft: 10 },
  actionBtn: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  barcode: { marginTop: 8, fontSize: 12, color: Colors.gray },
  modal: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, paddingTop: 20, backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.dark },
  modalBody: { flex: 1, padding: 14 },
  modalFooter: {
    flexDirection: 'row', padding: 14,
    backgroundColor: Colors.white,
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
});
