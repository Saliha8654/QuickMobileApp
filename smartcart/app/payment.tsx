import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Alert, TextInput, Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../hooks/useCart';
import { paymentApi } from '../services/api';
import { Colors, Shadow } from '../constants/theme';
import { Button, Card, Divider } from '../components/UI';

export default function PaymentScreen() {
  const router = useRouter();
  const { items, total, checkout } = useCart();
  const [loading, setLoading] = useState(false);
  const [orderId] = useState(`ORD-${Date.now()}`);

  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');

  const handleCardPayment = async () => {
    if (!cardNumber || !expiry || !cvc) {
      if (Platform.OS === 'web') {
        alert('Please fill in all card details to proceed (any dummy details work).');
      } else {
        Alert.alert('Incomplete', 'Please fill in all card details to proceed.');
      }
      return;
    }

    setLoading(true);
    try {
      // Simulate Stripe payment processing delay for demo
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Finalize cart & inventory locally
      await checkout();

      // Go to digital receipt
      router.replace('/receipt');
    } catch (e: any) {
      Alert.alert('Payment Error', e.message || 'Payment could not be processed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerBar}>
        <Ionicons name="card" size={28} color={Colors.primary} />
        <Text style={styles.headerTitle}>Credit Card Payment (Stripe)</Text>
      </View>

      {/* Order Summary */}
      <Card style={styles.summaryCard}>
        <Text style={styles.sectionTitle}>Order Summary</Text>
        <Text style={styles.orderIdText}>Order ID: {orderId}</Text>
        <Divider style={{ marginVertical: 10 }} />

        {items.slice(0, 3).map((item) => (
          <View key={item.id} style={styles.summaryItem}>
            <Text style={styles.summaryName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.summaryQty}>x{item.quantity}</Text>
            <Text style={styles.summaryItemTotal}>Rs. {item.line_total.toFixed(2)}</Text>
          </View>
        ))}
        {items.length > 3 && (
          <Text style={styles.moreItemsText}>+ {items.length - 3} more items</Text>
        )}

        <Divider style={{ marginVertical: 10 }} />
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Amount To Pay</Text>
          <Text style={styles.totalValue}>PKR {total.toFixed(2)}</Text>
        </View>
      </Card>

      {/* Card Info Mock */}
      <Card style={styles.cardInputContainer}>
        <Text style={styles.sectionTitle}>Card Information</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Card Number</Text>
          <TextInput
            style={styles.input}
            placeholder="XXXX XXXX XXXX XXXX"
            keyboardType="number-pad"
            value={cardNumber}
            onChangeText={setCardNumber}
            maxLength={19}
          />
        </View>

        <View style={styles.rowInputs}>
          <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
            <Text style={styles.inputLabel}>Expiry Date</Text>
            <TextInput
              style={styles.input}
              placeholder="MM/YY"
              value={expiry}
              onChangeText={setExpiry}
              maxLength={5}
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
            <Text style={styles.inputLabel}>CVC</Text>
            <TextInput
              style={styles.input}
              placeholder="123"
              keyboardType="number-pad"
              secureTextEntry
              value={cvc}
              onChangeText={setCvc}
              maxLength={4}
            />
          </View>
        </View>

        <View style={styles.secureNote}>
          <Ionicons name="lock-closed" size={14} color={Colors.gray} />
          <Text style={styles.secureText}>
            Payments processed securely via Stripe
          </Text>
        </View>
      </Card>

      <Button
        title={`Pay PKR ${total.toFixed(2)}`}
        onPress={handleCardPayment}
        loading={loading}
        disabled={items.length === 0}
        fullWidth
        style={{ marginTop: 8 }}
      />
      <Button
        title="Cancel"
        variant="ghost"
        onPress={() => router.back()}
        fullWidth
        style={{ marginTop: 8 }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, paddingBottom: 40 },
  headerBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.dark, marginLeft: 10 },
  summaryCard: { marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.dark, marginBottom: 8 },
  orderIdText: { fontSize: 13, color: Colors.gray, marginBottom: 4 },
  summaryItem: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 6,
  },
  summaryName: { flex: 2, fontSize: 14, color: Colors.dark, marginRight: 8 },
  summaryQty: { flex: 1, fontSize: 14, color: Colors.gray, textAlign: 'center' },
  summaryItemTotal: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.dark, textAlign: 'right' },
  moreItemsText: { fontSize: 13, color: Colors.primary, fontStyle: 'italic', marginTop: 4 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  totalLabel: { fontSize: 17, fontWeight: '700', color: Colors.dark },
  totalValue: { fontSize: 20, fontWeight: '800', color: Colors.primary },
  cardInputContainer: { marginBottom: 20 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 13, color: Colors.gray, fontWeight: '600', marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: Colors.border,
    borderRadius: 8, padding: 12, fontSize: 16,
    backgroundColor: Colors.white
  },
  rowInputs: { flexDirection: 'row', justifyContent: 'space-between' },
  secureNote: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 8, justifyContent: 'center',
  },
  secureText: { fontSize: 13, color: Colors.gray },
});
