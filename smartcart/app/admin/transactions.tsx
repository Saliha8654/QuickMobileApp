import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, Alert, ActivityIndicator, TextInput, Modal, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { adminApi, Transaction } from '../../services/api';
import { Colors } from '../../constants/theme';
import { Card, StatusChip, EmptyState, Divider } from '../../components/UI';

const SORTS = [
  { label: 'Newest First', value: 'date_desc' },
  { label: 'Oldest First', value: 'date_asc' },
  { label: 'Amount ↑', value: 'amount_asc' },
  { label: 'Amount ↓', value: 'amount_desc' },
];

export default function TransactionsScreen() {
  const { token } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');
  const [selected, setSelected] = useState<Transaction | null>(null);

  const load = async (s?: string, sort?: string) => {
    if (!token) return;
    try {
      const res = await adminApi.getTransactions(token, s, sort || sortBy);
      setTransactions(res.transactions);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const parseDetails = (details: string) => {
    try { return JSON.parse(details); } catch { return []; }
  };

  const statusToChip = (status: string): 'success' | 'error' | 'warning' | 'info' => {
    if (status === 'completed') return 'success';
    if (status === 'failed') return 'error';
    if (status === 'pending') return 'warning';
    return 'info';
  };

  const renderItem = ({ item }: { item: Transaction }) => (
    <TouchableOpacity onPress={() => setSelected(item)} activeOpacity={0.85}>
      <Card style={styles.txCard}>
        <View style={styles.txRow}>
          <View>
            <Text style={styles.txId}>#{item.id}</Text>
            <Text style={styles.txDate}>{item.timestamp}</Text>
          </View>
          <View style={styles.txRight}>
            <Text style={styles.txAmount}>Rs. {item.total_amount.toFixed(2)}</Text>
            <StatusChip label={item.payment_status} status={statusToChip(item.payment_status)} />
          </View>
        </View>
        {item.payment_method && (
          <Text style={styles.txMethod}>
            <Ionicons name="card" size={12} /> {item.payment_method}
          </Text>
        )}
      </Card>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search & Sort */}
      <View style={styles.controls}>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={Colors.gray} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by ID..."
            placeholderTextColor={Colors.gray}
            value={search}
            onChangeText={(t) => {
              setSearch(t);
              load(t, sortBy);
            }}
          />
        </View>
        <View style={styles.sortWrap}>
          {SORTS.map((s) => (
            <TouchableOpacity
              key={s.value}
              style={[styles.sortBtn, sortBy === s.value && styles.sortActive]}
              onPress={() => { setSortBy(s.value); load(search, s.value); }}
            >
              <Text style={[styles.sortText, sortBy === s.value && styles.sortActiveText]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={(t) => String(t.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(search, sortBy); }}
              tintColor={Colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState icon="🧾" title="No transactions" subtitle="Completed checkouts will appear here" />
          }
        />
      )}

      {/* Transaction Detail Modal */}
      <Modal
        visible={!!selected}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelected(null)}
      >
        {selected && (
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Transaction #{selected.id}</Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Ionicons name="close" size={26} color={Colors.dark} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody}>
              <Card style={{ marginBottom: 14 }}>
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Status</Text>
                  <StatusChip label={selected.payment_status} status={statusToChip(selected.payment_status)} />
                </View>
                <Divider style={{ marginVertical: 8 }} />
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Date & Time</Text>
                  <Text style={styles.detValue}>{selected.timestamp}</Text>
                </View>
                <Divider style={{ marginVertical: 8 }} />
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Payment Method</Text>
                  <Text style={styles.detValue}>{selected.payment_method || 'N/A'}</Text>
                </View>
                <Divider style={{ marginVertical: 8 }} />
                <View style={styles.detRow}>
                  <Text style={styles.detLabel}>Total</Text>
                  <Text style={[styles.detValue, { color: Colors.primary, fontSize: 18, fontWeight: '800' }]}>
                    Rs. {selected.total_amount.toFixed(2)}
                  </Text>
                </View>
              </Card>

              <Text style={styles.itemsTitle}>Items Purchased</Text>
              {parseDetails(selected.details).map((item: any, i: number) => (
                <Card key={i} style={{ marginBottom: 8 }}>
                  <View style={styles.detRow}>
                    <Text style={styles.detLabel} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.detValue}>×{item.quantity}</Text>
                  </View>
                  <View style={styles.detRow}>
                    <Text style={{ fontSize: 12, color: Colors.gray }}>
                      Rs. {item.unit_price?.toFixed(2)} each
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.primary }}>
                      Rs. {item.total?.toFixed(2)}
                    </Text>
                  </View>
                </Card>
              ))}
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  controls: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    padding: 10,
  },
  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8,
    marginBottom: 8, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.dark },
  sortWrap: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  sortBtn: {
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, backgroundColor: Colors.lightGray,
  },
  sortActive: { backgroundColor: Colors.primary },
  sortText: { fontSize: 12, color: Colors.gray, fontWeight: '500' },
  sortActiveText: { color: Colors.white, fontWeight: '700' },
  list: { padding: 12, paddingBottom: 24 },
  txCard: { marginBottom: 8 },
  txRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  txId: { fontSize: 15, fontWeight: '700', color: Colors.dark },
  txDate: { fontSize: 12, color: Colors.gray, marginTop: 2 },
  txRight: { alignItems: 'flex-end', gap: 4 },
  txAmount: { fontSize: 16, fontWeight: '800', color: Colors.primary },
  txMethod: { fontSize: 12, color: Colors.gray, marginTop: 6 },
  modal: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, paddingTop: 20, backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.dark },
  modalBody: { flex: 1, padding: 14 },
  detRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detLabel: { fontSize: 14, color: Colors.gray, flex: 1 },
  detValue: { fontSize: 14, fontWeight: '600', color: Colors.dark },
  itemsTitle: { fontSize: 16, fontWeight: '700', color: Colors.dark, marginBottom: 10 },
});
