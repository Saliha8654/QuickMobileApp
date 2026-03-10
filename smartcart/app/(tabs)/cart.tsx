import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Image, Alert, ActivityIndicator, RefreshControl, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../hooks/useCart';
import { CartItem } from '../../services/api';
import { Colors, Shadow } from '../../constants/theme';
import { Button, Card, EmptyState, Divider, StatusChip } from '../../components/UI';

export default function CartScreen() {
  const router = useRouter();
  const { items, total, isLoading, refresh, updateItem, removeItem, clearCart } = useCart();
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  useEffect(() => { refresh(); }, []);

  const handleQtyChange = async (item: CartItem, delta: number) => {
    const newQty = item.quantity + delta;
    if (newQty < 1) {
      const msg = `Remove ${item.name} from cart?`;
      if (Platform.OS === 'web') {
        if (confirm(msg)) {
          setUpdatingId(item.id);
          try { await removeItem(item.id); } catch (e: any) { alert(e.message); }
          finally { setUpdatingId(null); }
        }
      } else {
        Alert.alert('Remove Item?', msg, [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove', style: 'destructive',
            onPress: async () => {
              setUpdatingId(item.id);
              try { await removeItem(item.id); } catch (e: any) { Alert.alert('Error', e.message); }
              finally { setUpdatingId(null); }
            },
          },
        ]);
      }
      return;
    }
    setUpdatingId(item.id);
    try {
      await updateItem(item.id, newQty);
    } catch (e: any) {
      if (Platform.OS === 'web') alert(e.message);
      else Alert.alert('Error', e.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleClear = () => {
    const msg = 'Remove all items from your cart?';
    if (Platform.OS === 'web') {
      if (confirm(msg)) clearCart();
    } else {
      Alert.alert('Clear Cart?', msg, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: clearCart },
      ]);
    }
  };

  const handleCheckout = async () => {
    if (items.length === 0) return;
    router.push('/weight-verification');
  };

  const renderItem = ({ item }: { item: CartItem }) => (
    <Card style={styles.itemCard}>
      <View style={styles.itemRow}>
        {/* Image */}
        <View style={styles.itemImg}>
          {item.image_url ? (
            <Image source={{ uri: item.image_url }} style={styles.itemImgInner} resizeMode="cover" />
          ) : (
            <Text style={{ fontSize: 28 }}>📦</Text>
          )}
        </View>

        {/* Details */}
        <View style={styles.itemDetails}>
          <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
          <Text style={styles.itemPrice}>Rs. {item.price.toFixed(2)} each</Text>
          {item.weight_verified ? (
            <StatusChip label="Weight ✓" status="success" />
          ) : null}
        </View>

        {/* Delete */}
        <TouchableOpacity
          onPress={() => {
            const msg = `Remove ${item.name}?`;
            if (Platform.OS === 'web') {
              if (confirm(msg)) {
                setUpdatingId(item.id);
                removeItem(item.id).finally(() => setUpdatingId(null));
              }
            } else {
              Alert.alert('Remove', msg, [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Remove', style: 'destructive',
                  onPress: async () => {
                    setUpdatingId(item.id);
                    try { await removeItem(item.id); }
                    catch (e: any) { Alert.alert('Error', e.message); }
                    finally { setUpdatingId(null); }
                  }
                },
              ]);
            }
          }}
          style={styles.deleteBtn}
        >
          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
        </TouchableOpacity>
      </View>

      <Divider style={{ marginVertical: 10 }} />

      {/* Qty & Line Total */}
      <View style={styles.qtyRow}>
        <View style={styles.qtyControl}>
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() => handleQtyChange(item, -1)}
            disabled={updatingId === item.id}
          >
            <Ionicons name="remove" size={18} color={Colors.primary} />
          </TouchableOpacity>
          {updatingId === item.id ? (
            <ActivityIndicator size="small" color={Colors.primary} style={{ width: 36 }} />
          ) : (
            <Text style={styles.qtyText}>{item.quantity}</Text>
          )}
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() => handleQtyChange(item, 1)}
            disabled={updatingId === item.id}
          >
            <Ionicons name="add" size={18} color={Colors.primary} />
          </TouchableOpacity>
        </View>
        <Text style={styles.lineTotal}>Rs. {item.line_total.toFixed(2)}</Text>
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      {/* Header actions */}
      {items.length > 0 && (
        <View style={styles.headerActions}>
          <Text style={styles.cartCount}>{items.reduce((s, i) => s + i.quantity, 0)} items</Text>
          <TouchableOpacity onPress={handleClear}>
            <Text style={styles.clearBtn}>Clear All</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={refresh} tintColor={Colors.primary} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="🛒"
            title="Your cart is empty"
            subtitle="Browse products or scan items to add them here"
          />
        }
      />

      {/* Summary & Checkout */}
      {items.length > 0 && (
        <View style={styles.footer}>
          <Card style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>Rs. {total.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Items</Text>
              <Text style={styles.summaryValue}>
                {items.reduce((s, i) => s + i.quantity, 0)}
              </Text>
            </View>
            <Divider style={{ marginVertical: 10 }} />
            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>Rs. {total.toFixed(2)}</Text>
            </View>
          </Card>
          <Button
            title="Verify Weight"
            onPress={() => router.push('/weight-verification')}
            fullWidth
            style={{ marginTop: 10 }}
            icon={<Ionicons name="scale-outline" size={20} color={Colors.white} />}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  headerActions: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  cartCount: { fontSize: 14, color: Colors.gray, fontWeight: '500' },
  clearBtn: { fontSize: 14, color: Colors.danger, fontWeight: '600' },
  list: { padding: 12, paddingBottom: 24 },
  itemCard: { marginBottom: 10 },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  itemImg: {
    width: 64, height: 64, borderRadius: 10,
    backgroundColor: Colors.lightGray,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  itemImgInner: { width: '100%', height: '100%' },
  itemDetails: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', color: Colors.dark, marginBottom: 4 },
  itemPrice: { fontSize: 13, color: Colors.gray, marginBottom: 4 },
  deleteBtn: {
    padding: 6, borderRadius: 8,
    backgroundColor: Colors.dangerLight,
  },
  qtyRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  qtyControl: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 10, overflow: 'hidden',
  },
  qtyBtn: {
    paddingHorizontal: 14, paddingVertical: 6,
    backgroundColor: Colors.lightGray,
  },
  qtyText: {
    paddingHorizontal: 16, fontSize: 15, fontWeight: '700', color: Colors.dark, minWidth: 36, textAlign: 'center',
  },
  lineTotal: { fontSize: 16, fontWeight: '700', color: Colors.primary },
  footer: { padding: 12, backgroundColor: Colors.background, borderTopWidth: 1, borderTopColor: Colors.border },
  summaryCard: { padding: 14 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  summaryLabel: { fontSize: 14, color: Colors.gray },
  summaryValue: { fontSize: 14, color: Colors.dark, fontWeight: '500' },
  totalLabel: { fontSize: 16, fontWeight: '700', color: Colors.dark },
  totalValue: { fontSize: 18, fontWeight: '800', color: Colors.primary },
});
