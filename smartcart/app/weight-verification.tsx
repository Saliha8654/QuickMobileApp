import React, { useState, useEffect } from 'react';
import {
    View, Text, StyleSheet, ScrollView, Alert,
    ActivityIndicator, Platform, TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../hooks/useCart';
import { weightSensorApi } from '../services/api';
import { Colors, Shadow } from '../constants/theme';
import { Button, Card, Divider, StatusChip } from '../components/UI';

export default function WeightVerificationScreen() {
    const router = useRouter();
    const { items, total, refresh } = useCart();
    const [actualWeight, setActualWeight] = useState(0);
    const [isVerifying, setIsVerifying] = useState(false);
    const [verificationStatus, setVerificationStatus] = useState<null | 'matched' | 'unmatched'>(null);
    const [verifiedItems, setVerifiedItems] = useState<any[]>([]);

    useEffect(() => {
        refresh();
    }, []);

    const totalExpected = items.reduce((sum, item) => sum + (item.expected_weight_g || 0) * item.quantity, 0);

    const handleVerify = async () => {
        setIsVerifying(true);
        setVerificationStatus(null);
        try {
            // First, read what the sensor currently says
            const readRes = await weightSensorApi.read();
            const sensorWeight = readRes.weight_g;

            console.log(`[WeightVerification] Sensor reading: ${sensorWeight}g`);

            // If sensor is reading 0 or -999, it's not ready
            if (sensorWeight <= 0 && totalExpected > 0) {
                setActualWeight(0);
                setVerificationStatus('unmatched');
                if (Platform.OS === 'web') {
                    alert('Weight sensor is not reading. Please ensure:\n1. The Arduino/scale is connected via USB.\n2. The backend was restarted after connecting the scale.\n3. The scale is not empty — place all items on it first.');
                } else {
                    Alert.alert(
                        'Sensor Not Ready',
                        'The weight sensor is reading 0g. Please ensure:\n\n• The scale is connected via USB.\n• All items are placed on the scale.\n• Try restarting the backend server.',
                        [{ text: 'OK' }]
                    );
                }
                return;
            }

            if (sensorWeight === -999) {
                Alert.alert('Scale Error', "Scale not calibrated. Please calibrate it first.");
                setVerificationStatus('unmatched');
                return;
            }

            // Now do the full cart verification
            const res = await weightSensorApi.verifyCart(0.1);
            setActualWeight(res.actual_weight_g);
            setVerifiedItems(items.map(item => {
                const itemExpected = (item.expected_weight_g || 0) * item.quantity;
                const proportion = totalExpected > 0 ? itemExpected / totalExpected : 1 / items.length;
                const detected = res.actual_weight_g * proportion;
                const tolerance = itemExpected * 0.1;
                const matched = Math.abs(detected - itemExpected) <= tolerance;
                return { ...item, detectedWeight: detected, matched };
            }));

            setVerificationStatus(res.verified ? 'matched' : 'unmatched');
        } catch (error: any) {
            console.error('[Weight Verification] Error:', error);
            if (Platform.OS === 'web') {
                alert(error.message || 'Failed to read from weight sensor');
            } else {
                Alert.alert('Error', error.message || 'Failed to read from weight sensor');
            }
        } finally {
            setIsVerifying(false);
        }
    };

    const handleCheckout = () => {
        router.push('/payment');
    };

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.header}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="scale" size={40} color={Colors.white} />
                    </View>
                    <Text style={styles.title}>Weight Verification</Text>
                    <Text style={styles.subtitle}>Place your items on the scale to verify your cart</Text>
                </View>

                <Card style={styles.tableCard}>
                    <View style={styles.tableHeader}>
                        <Text style={[styles.headerText, { flex: 2 }]}>Product</Text>
                        <Text style={[styles.headerText, { flex: 1, textAlign: 'center' }]}>Qty</Text>
                        <Text style={[styles.headerText, { flex: 1, textAlign: 'right' }]}>Exp (g)</Text>
                    </View>
                    <Divider />

                    {items.map((item) => (
                        <View key={item.id} style={styles.tableRow}>
                            <Text style={[styles.rowText, { flex: 2 }]} numberOfLines={1}>{item.name}</Text>
                            <Text style={[styles.rowText, { flex: 1, textAlign: 'center' }]}>{item.quantity}</Text>
                            <Text style={[styles.rowText, { flex: 1, textAlign: 'right' }]}>
                                {((item.expected_weight_g || 0) * item.quantity).toFixed(0)}g
                            </Text>
                        </View>
                    ))}

                    <Divider />
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Total Expected</Text>
                        <Text style={styles.totalValue}>{totalExpected.toFixed(0)}g</Text>
                    </View>
                </Card>

                {verificationStatus && (
                    <Card style={[styles.resultCard, verificationStatus === 'matched' ? styles.matchedCard : styles.unmatchedCard]}>
                        <View style={styles.resultHeader}>
                            <Ionicons
                                name={verificationStatus === 'matched' ? 'checkmark-circle' : 'warning'}
                                size={24}
                                color={verificationStatus === 'matched' ? Colors.accent : Colors.danger}
                            />
                            <Text style={[styles.resultTitle, { color: verificationStatus === 'matched' ? Colors.accent : Colors.danger }]}>
                                {verificationStatus === 'matched' ? 'Weight Verified' : 'Weight Mismatch'}
                            </Text>
                        </View>
                        <Text style={styles.resultText}>
                            {verificationStatus === 'matched'
                                ? 'Your items match the expected weight. You can now proceed to payment.'
                                : 'The measured weight does not match your cart. Please ensure all items are on the scale.'}
                        </Text>
                        <View style={styles.measuredRow}>
                            <Text style={styles.measuredLabel}>Actual Weight:</Text>
                            <Text style={styles.measuredValue}>{actualWeight.toFixed(1)}g</Text>
                        </View>
                    </Card>
                )}

                <Button
                    title={isVerifying ? 'Verifying...' : 'Verify Weight'}
                    onPress={handleVerify}
                    loading={isVerifying}
                    fullWidth
                    icon={<Ionicons name="scan" size={20} color={Colors.white} />}
                    style={{ marginTop: 20 }}
                />

                {verificationStatus === 'matched' && (
                    <Button
                        title="Proceed to Checkout"
                        onPress={handleCheckout}
                        fullWidth
                        style={{ marginTop: 10 }}
                    />
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },
    content: { padding: 16, paddingBottom: 40 },
    header: { alignItems: 'center', marginVertical: 24 },
    iconContainer: {
        width: 80, height: 80, borderRadius: 24,
        backgroundColor: Colors.primary,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 16, ...Shadow.modal,
    },
    title: { fontSize: 24, fontWeight: '800', color: Colors.dark },
    subtitle: { fontSize: 14, color: Colors.gray, marginTop: 4, textAlign: 'center' },
    tableCard: { padding: 16, marginBottom: 16 },
    tableHeader: { flexDirection: 'row', paddingBottom: 10 },
    headerText: { fontSize: 13, fontWeight: '700', color: Colors.gray, textTransform: 'uppercase' },
    tableRow: { flexDirection: 'row', paddingVertical: 12 },
    rowText: { fontSize: 14, color: Colors.dark, fontWeight: '500' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
    totalLabel: { fontSize: 16, fontWeight: '700', color: Colors.dark },
    totalValue: { fontSize: 16, fontWeight: '700', color: Colors.primary },
    resultCard: { padding: 16, marginBottom: 16, borderWidth: 1 },
    matchedCard: { borderColor: Colors.accent, backgroundColor: Colors.accentLight + '20' },
    unmatchedCard: { borderColor: Colors.danger, backgroundColor: Colors.dangerLight + '20' },
    resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    resultTitle: { fontSize: 18, fontWeight: '700' },
    resultText: { fontSize: 14, color: Colors.dark, lineHeight: 20 },
    measuredRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 8 },
    measuredLabel: { fontSize: 15, color: Colors.gray, fontWeight: '600' },
    measuredValue: { fontSize: 18, fontWeight: '800', color: Colors.dark },
});
