import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, Alert, TouchableOpacity,
  ActivityIndicator, ScrollView, Image, Modal,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { detectApi, Detection } from '../../services/api';
import { useCart } from '../../hooks/useCart';
import { Colors, Shadow } from '../../constants/theme';
import { Button, Card, StatusChip } from '../../components/UI';

export default function ScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);
  const { addItem } = useCart();

  const [scanning, setScanning] = useState(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [autoScan, setAutoScan] = useState(false);
  const autoScanRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => { if (autoScanRef.current) clearInterval(autoScanRef.current); };
  }, []);

  const handleCapture = async () => {
    if (!cameraRef.current || scanning) return;
    setScanning(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: false,
      });
      const result = await detectApi.detectImage(photo.uri);
      setDetections(result.detections || []);
      setShowResults(true);
    } catch (e: any) {
      Alert.alert('Detection Error', e.message || 'Failed to detect products');
    } finally {
      setScanning(false);
    }
  };

  const toggleAutoScan = () => {
    if (autoScan) {
      if (autoScanRef.current) clearInterval(autoScanRef.current);
      autoScanRef.current = null;
      setAutoScan(false);
    } else {
      setAutoScan(true);
      autoScanRef.current = setInterval(handleCapture, 2500);
    }
  };

  const handleAddToCart = async (det: Detection) => {
    if (!det.product) return;
    setAddingId(det.product.id);
    try {
      await addItem(det.product.id);
      Alert.alert('Added!', `${det.product.name} added to cart`);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setAddingId(null);
    }
  };

  if (!permission) return <View style={styles.center}><ActivityIndicator color={Colors.primary} /></View>;

  if (!permission.granted) {
    return (
      <View style={styles.permWrap}>
        <Text style={styles.permIcon}>📷</Text>
        <Text style={styles.permTitle}>Camera Permission Required</Text>
        <Text style={styles.permSub}>SmartCart needs camera access to detect products</Text>
        <Button title="Grant Permission" onPress={requestPermission} style={{ marginTop: 20, minWidth: 200 }} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Camera */}
      <View style={styles.cameraWrap}>
        <CameraView ref={cameraRef} style={styles.camera} facing={facing}>
          {/* Overlay frame */}
          <View style={styles.overlay}>
            <View style={styles.scanFrame}>
              <View style={[styles.corner, styles.tl]} />
              <View style={[styles.corner, styles.tr]} />
              <View style={[styles.corner, styles.bl]} />
              <View style={[styles.corner, styles.br]} />
              {scanning && (
                <View style={styles.scanLine} />
              )}
            </View>
            <Text style={styles.hint}>
              {autoScan ? '🔄 Auto-scanning...' : 'Point camera at product and press scan'}
            </Text>
          </View>

          {/* Top controls */}
          <View style={styles.topControls}>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => setFacing(f => f === 'back' ? 'front' : 'back')}
            >
              <Ionicons name="camera-reverse" size={22} color={Colors.white} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.iconBtn, autoScan && { backgroundColor: Colors.accent }]}
              onPress={toggleAutoScan}
            >
              <Ionicons name="refresh" size={22} color={Colors.white} />
            </TouchableOpacity>
          </View>
        </CameraView>
      </View>

      {/* Scan button */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.scanBtn, scanning && { opacity: 0.6 }]}
          onPress={handleCapture}
          disabled={scanning}
          activeOpacity={0.8}
        >
          {scanning ? (
            <ActivityIndicator color={Colors.white} size="large" />
          ) : (
            <Ionicons name="scan" size={32} color={Colors.white} />
          )}
        </TouchableOpacity>
        <Text style={styles.scanLabel}>{scanning ? 'Detecting...' : 'Tap to Scan'}</Text>
      </View>

      {/* Results Modal */}
      <Modal
        visible={showResults}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowResults(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {detections.length > 0
                ? `Found ${detections.length} product${detections.length > 1 ? 's' : ''}`
                : 'No Products Detected'}
            </Text>
            <TouchableOpacity onPress={() => setShowResults(false)}>
              <Ionicons name="close" size={26} color={Colors.dark} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.resultsList} showsVerticalScrollIndicator={false}>
            {detections.length === 0 ? (
              <View style={styles.noDetection}>
                <Text style={styles.noDetectionIcon}>🔍</Text>
                <Text style={styles.noDetectionText}>No products found</Text>
                <Text style={styles.noDetectionSub}>
                  Try moving closer, improving lighting, or adjusting the angle
                </Text>
              </View>
            ) : (
              detections.map((det, idx) => (
                <Card key={idx} style={styles.detCard}>
                  <View style={styles.detRow}>
                    {/* Image */}
                    <View style={styles.detImg}>
                      {det.product?.image_url ? (
                        <Image
                          source={{ uri: det.product.image_url }}
                          style={styles.detImgInner}
                          resizeMode="cover"
                        />
                      ) : (
                        <Text style={{ fontSize: 32 }}>📦</Text>
                      )}
                    </View>

                    {/* Info */}
                    <View style={styles.detInfo}>
                      <Text style={styles.detName}>
                        {det.product?.name || `Class ${det.class}`}
                      </Text>
                      <View style={styles.detMeta}>
                        <StatusChip
                          label={`${(det.score * 100).toFixed(0)}% conf`}
                          status={det.score > 0.7 ? 'success' : det.score > 0.4 ? 'warning' : 'error'}
                        />
                        {det.barcode_verified && (
                          <StatusChip label="Barcode ✓" status="success" />
                        )}
                      </View>
                      {det.product && (
                        <>
                          <Text style={styles.detPrice}>
                            Rs. {det.product.price.toFixed(2)}
                          </Text>
                          {det.barcode_value && (
                            <Text style={styles.detBarcode}>📊 {det.barcode_value}</Text>
                          )}
                        </>
                      )}
                    </View>
                  </View>

                  {det.product && (
                    <Button
                      title={addingId === det.product.id ? 'Adding...' : 'Add to Cart'}
                      loading={addingId === det.product.id}
                      onPress={() => handleAddToCart(det)}
                      disabled={det.product.inventory === 0}
                      style={{ marginTop: 10 }}
                      fullWidth
                    />
                  )}
                  {det.product && det.product.inventory === 0 && (
                    <Text style={styles.outOfStock}>Out of stock</Text>
                  )}
                </Card>
              ))
            )}
          </ScrollView>

          {detections.length > 0 && (
            <View style={styles.modalFooter}>
              <Button
                title="Scan Again"
                variant="ghost"
                onPress={() => { setShowResults(false); setDetections([]); }}
                style={{ flex: 1, marginRight: 8 }}
              />
              <Button
                title="View Cart"
                onPress={() => setShowResults(false)}
                style={{ flex: 1 }}
              />
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const CORNER = 24;
const BORDER = 3;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  permWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: Colors.background, padding: 24,
  },
  permIcon: { fontSize: 64, marginBottom: 16 },
  permTitle: { fontSize: 20, fontWeight: '700', color: Colors.dark, marginBottom: 8 },
  permSub: { fontSize: 14, color: Colors.gray, textAlign: 'center' },
  cameraWrap: { flex: 1 },
  camera: { flex: 1 },
  overlay: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  scanFrame: {
    width: 260, height: 260,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER, height: CORNER,
    borderColor: Colors.white,
  },
  tl: { top: 0, left: 0, borderTopWidth: BORDER, borderLeftWidth: BORDER },
  tr: { top: 0, right: 0, borderTopWidth: BORDER, borderRightWidth: BORDER },
  bl: { bottom: 0, left: 0, borderBottomWidth: BORDER, borderLeftWidth: BORDER },
  br: { bottom: 0, right: 0, borderBottomWidth: BORDER, borderRightWidth: BORDER },
  scanLine: {
    position: 'absolute',
    top: '50%',
    left: 0, right: 0,
    height: 2,
    backgroundColor: Colors.primary,
  },
  hint: {
    color: Colors.white, fontSize: 13,
    marginTop: 20, textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 20,
  },
  topControls: {
    position: 'absolute', top: 12, right: 12,
    flexDirection: 'column', gap: 8,
  },
  iconBtn: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 24, width: 44, height: 44,
    alignItems: 'center', justifyContent: 'center',
  },
  controls: {
    backgroundColor: Colors.dark,
    paddingVertical: 24,
    alignItems: 'center',
  },
  scanBtn: {
    width: 76, height: 76,
    borderRadius: 38,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    ...Shadow.modal,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  scanLabel: {
    color: Colors.white, fontSize: 13,
    marginTop: 8, fontWeight: '500',
  },
  modal: { flex: 1, backgroundColor: Colors.background },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 16, paddingTop: 20,
    backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: Colors.dark },
  resultsList: { flex: 1, padding: 12 },
  noDetection: { alignItems: 'center', paddingVertical: 60 },
  noDetectionIcon: { fontSize: 56, marginBottom: 12 },
  noDetectionText: { fontSize: 18, fontWeight: '600', color: Colors.dark, marginBottom: 6 },
  noDetectionSub: { fontSize: 13, color: Colors.gray, textAlign: 'center', paddingHorizontal: 32 },
  detCard: { marginBottom: 10 },
  detRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  detImg: {
    width: 72, height: 72,
    borderRadius: 10, overflow: 'hidden',
    backgroundColor: Colors.lightGray,
    alignItems: 'center', justifyContent: 'center',
  },
  detImgInner: { width: '100%', height: '100%' },
  detInfo: { flex: 1 },
  detName: { fontSize: 15, fontWeight: '700', color: Colors.dark, marginBottom: 4 },
  detMeta: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  detPrice: { fontSize: 16, fontWeight: '700', color: Colors.primary },
  detBarcode: { fontSize: 12, color: Colors.gray, marginTop: 2 },
  outOfStock: { textAlign: 'center', color: Colors.danger, fontSize: 13, marginTop: 8, fontWeight: '600' },
  modalFooter: {
    flexDirection: 'row', padding: 12,
    backgroundColor: Colors.white,
    borderTopWidth: 1, borderTopColor: Colors.border,
  },
});
