import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Image, Alert, ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { productsApi, Product, weightApi } from '../../services/api';
import { useCart } from '../../hooks/useCart';
import { Colors, Shadow } from '../../constants/theme';
import { Button, Card, Divider, StatusChip, Input } from '../../components/UI';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);

  // Weight verification
  const [measuredWeight, setMeasuredWeight] = useState('');
  const [weightResult, setWeightResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    productsApi.list()
      .then((products) => {
        const p = products.find((p) => String(p.id) === id);
        if (p) setProduct(p);
        else Alert.alert('Not Found', 'Product not found');
      })
      .catch((e) => Alert.alert('Error', e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAdd = async () => {
    if (!product) return;
    setAdding(true);
    try {
      await addItem(product.id, qty);
      Alert.alert('Added!', `${product.name} added to cart`, [
        { text: 'View Cart', onPress: () => router.push('/(tabs)/cart') },
        { text: 'Continue Shopping' },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setAdding(false);
    }
  };

  const handleVerifyWeight = async () => {
    if (!product?.expected_weight_g || !measuredWeight) return;
    setVerifying(true);
    try {
      const result = await weightApi.verify(
        parseFloat(measuredWeight),
        product.expected_weight_g,
        0.1
      );
      setWeightResult(result);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!product) return null;

  const inStock = product.inventory > 0;
  const lowStock = product.inventory > 0 && product.inventory < 10;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Image */}
      <View style={styles.imgBox}>
        {product.image_url ? (
          <Image source={{ uri: product.image_url }} style={styles.img} resizeMode="contain" />
        ) : (
          <Text style={styles.imgPlaceholder}>📦</Text>
        )}
      </View>

      <View style={styles.body}>
        {/* Header */}
        <View style={styles.nameRow}>
          <Text style={styles.name}>{product.name}</Text>
          <StatusChip
            label={inStock ? (lowStock ? 'Low Stock' : 'In Stock') : 'Out of Stock'}
            status={inStock ? (lowStock ? 'warning' : 'success') : 'error'}
          />
        </View>

        <Text style={styles.price}>Rs. {product.price.toFixed(2)}</Text>

        {/* Details */}
        <Card style={styles.detailCard}>
          {[
            { label: 'Product ID', value: `#${product.id}` },
            { label: 'Class ID', value: String(product.class_id) },
            { label: 'Stock', value: `${product.inventory} units` },
            product.expected_weight_g
              ? { label: 'Expected Weight', value: `${product.expected_weight_g}g` }
              : null,
            product.barcode ? { label: 'Barcode', value: product.barcode } : null,
          ]
            .filter(Boolean)
            .map((row, i) => (
              <View key={i}>
                {i > 0 && <Divider style={{ marginVertical: 8 }} />}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{row!.label}</Text>
                  <Text style={styles.detailValue}>{row!.value}</Text>
                </View>
              </View>
            ))}
        </Card>

        {/* Weight verification */}
        {product.expected_weight_g && (
          <Card style={styles.weightCard}>
            <Text style={styles.cardTitle}>Weight Verification</Text>
            <Text style={styles.cardSub}>
              Expected: {product.expected_weight_g}g (±10%)
            </Text>
            <Input
              label="Measured Weight (g)"
              placeholder={`Expected ~${product.expected_weight_g}g`}
              value={measuredWeight}
              onChangeText={setMeasuredWeight}
              keyboardType="numeric"
            />
            <Button
              title="Verify Weight"
              variant="secondary"
              onPress={handleVerifyWeight}
              loading={verifying}
              fullWidth
            />
            {weightResult && (
              <View style={[
                styles.weightResult,
                { backgroundColor: weightResult.ok ? Colors.accentLight : Colors.dangerLight }
              ]}>
                <Ionicons
                  name={weightResult.ok ? 'checkmark-circle' : 'close-circle'}
                  size={20}
                  color={weightResult.ok ? Colors.accent : Colors.danger}
                />
                <Text style={[
                  styles.weightResultText,
                  { color: weightResult.ok ? Colors.accent : Colors.danger }
                ]}>
                  {weightResult.ok ? 'Weight verified!' : 'Weight mismatch'}
                  {' '}({weightResult.lower.toFixed(0)}g – {weightResult.upper.toFixed(0)}g)
                </Text>
              </View>
            )}
          </Card>
        )}

        {/* Qty & Add */}
        <Card style={styles.addCard}>
          <Text style={styles.cardTitle}>Add to Cart</Text>
          <View style={styles.qtyRow}>
            <TouchableOpacity
              style={styles.qtyBtn}
              onPress={() => setQty((q) => Math.max(1, q - 1))}
            >
              <Ionicons name="remove" size={20} color={Colors.primary} />
            </TouchableOpacity>
            <Text style={styles.qtyText}>{qty}</Text>
            <TouchableOpacity
              style={styles.qtyBtn}
              onPress={() => setQty((q) => Math.min(product.inventory, q + 1))}
            >
              <Ionicons name="add" size={20} color={Colors.primary} />
            </TouchableOpacity>
          </View>
          <Text style={styles.subtotal}>
            Subtotal: Rs. {(product.price * qty).toFixed(2)}
          </Text>
          <Button
            title={inStock ? 'Add to Cart' : 'Out of Stock'}
            onPress={handleAdd}
            loading={adding}
            disabled={!inStock}
            fullWidth
            style={{ marginTop: 12 }}
          />
        </Card>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  imgBox: {
    height: 280, backgroundColor: Colors.white,
    alignItems: 'center', justifyContent: 'center',
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  img: { width: '100%', height: '100%' },
  imgPlaceholder: { fontSize: 80 },
  body: { padding: 14 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  name: { flex: 1, fontSize: 22, fontWeight: '800', color: Colors.dark, marginRight: 10, lineHeight: 28 },
  price: { fontSize: 26, fontWeight: '800', color: Colors.primary, marginBottom: 16 },
  detailCard: { marginBottom: 14 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { fontSize: 13, color: Colors.gray },
  detailValue: { fontSize: 13, fontWeight: '600', color: Colors.dark },
  weightCard: { marginBottom: 14 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.dark, marginBottom: 4 },
  cardSub: { fontSize: 12, color: Colors.gray, marginBottom: 12 },
  weightResult: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 10, padding: 10, marginTop: 10,
  },
  weightResultText: { fontSize: 13, fontWeight: '600', flex: 1 },
  addCard: { marginBottom: 24 },
  qtyRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 20, marginVertical: 12,
  },
  qtyBtn: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  qtyText: { fontSize: 22, fontWeight: '700', color: Colors.dark, minWidth: 40, textAlign: 'center' },
  subtotal: { textAlign: 'center', fontSize: 15, fontWeight: '600', color: Colors.gray },
});
