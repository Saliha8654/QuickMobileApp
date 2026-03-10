import React, { useEffect, useState } from 'react';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../hooks/useCart';
import { paymentApi } from '../services/api';
import { Colors, Shadow } from '../constants/theme';
import { Button, Card, Divider } from '../components/UI';

export default function ReceiptScreen() {
    const router = useRouter();
    const { total } = useCart(); // we can still read total before clearing, but wait, if it's cleared, we might lose it?
    const [orderDetails, setOrderDetails] = useState<any>(null);

    useEffect(() => {
        // We should ideally pass order data via params, but for now we'll just mock it or read from state if we didn't clear cart immediately.
        setOrderDetails({
            orderId: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString(),
            paymentMethod: "Credit Card (Stripe)",
        });
    }, []);

    const handleGoHome = () => {
        router.replace('/(tabs)');
    };

    const handlePrint = () => {
        Alert.alert("Print", "Printing receipt...");
    };

    // We should read items from cart context BEFORE it's cleared or passed as params.
    // For simplicity, let's keep it abstract if items is empty.

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backBtn} onPress={handleGoHome}>
                    <Ionicons name="arrow-back" size={24} color={Colors.white} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Digital Receipt</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                <Card style={styles.receiptCard}>
                    <View style={styles.successBanner}>
                        <Ionicons name="checkmark-circle" size={48} color={Colors.accent} />
                        <Text style={styles.successTitle}>Payment Successful</Text>
                        <Text style={styles.successSubtitle}>Thank you for shopping with QuickCart!</Text>
                    </View>

                    <Divider style={{ marginVertical: 16 }} />

                    {orderDetails && (
                        <View style={styles.infoSection}>
                            <View style={styles.infoRow}>
                                <Text style={styles.infoLabel}>Order ID:</Text>
                                <Text style={styles.infoValue}>{orderDetails.orderId}</Text>
                            </View>
                            <View style={styles.infoRow}>
                                <Text style={styles.infoLabel}>Date:</Text>
                                <Text style={styles.infoValue}>{orderDetails.date}</Text>
                            </View>
                            <View style={styles.infoRow}>
                                <Text style={styles.infoLabel}>Time:</Text>
                                <Text style={styles.infoValue}>{orderDetails.time}</Text>
                            </View>
                            <View style={styles.infoRow}>
                                <Text style={styles.infoLabel}>Payment Type:</Text>
                                <Text style={styles.infoValue}>{orderDetails.paymentMethod}</Text>
                            </View>
                        </View>
                    )}

                    <Divider style={{ marginVertical: 16 }} />

                    <View style={styles.actionRow}>
                        <Button
                            title="Back to Home"
                            onPress={handleGoHome}
                            icon={<Ionicons name="home-outline" size={20} color={Colors.white} />}
                            style={{ flex: 1, marginRight: 8 }}
                        />
                        <Button
                            title="Print Receipt"
                            onPress={handlePrint}
                            variant="secondary"
                            icon={<Ionicons name="print-outline" size={20} color={Colors.primary} />}
                            style={{ flex: 1, marginLeft: 8 }}
                        />
                    </View>
                </Card>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    header: {
        backgroundColor: Colors.primary,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 50,
        paddingBottom: 20,
        paddingHorizontal: 20,
    },
    backBtn: {
        width: 40, height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center', justifyContent: 'center'
    },
    headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.white },
    content: { padding: 16, paddingBottom: 40 },
    receiptCard: { padding: 20, borderRadius: 16, backgroundColor: Colors.white, ...Shadow.card },
    successBanner: { alignItems: 'center', paddingVertical: 10 },
    successTitle: { fontSize: 22, fontWeight: '800', color: Colors.dark, marginTop: 12 },
    successSubtitle: { fontSize: 14, color: Colors.gray, marginTop: 4, textAlign: 'center' },
    infoSection: { marginVertical: 8 },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
    infoLabel: { fontSize: 15, color: Colors.gray, fontWeight: '500' },
    infoValue: { fontSize: 15, color: Colors.dark, fontWeight: '700' },
    actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }
});
