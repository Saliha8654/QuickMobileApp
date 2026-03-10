import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { adminApi, Metrics } from '../../services/api';
import { Colors, Shadow } from '../../constants/theme';
import { Card, SectionHeader } from '../../components/UI';

function MetricCard({ label, value, icon, color = Colors.primary }: {
  label: string; value: string; icon: string; color?: string;
}) {
  return (
    <Card style={[styles.metricCard, { borderLeftColor: color }]}>
      <Text style={styles.metricIcon}>{icon}</Text>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </Card>
  );
}

export default function MetricsScreen() {
  const { token } = useAuth();
  const [data, setData] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    if (!token) return;
    try {
      const res = await adminApi.getMetrics(token);
      setData(res);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const m = data?.metrics;
  const charts = data?.charts;

  const maxSale = Math.max(...(charts?.sales_by_day.map((d) => d.sales) || [1]), 1);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing}
          onRefresh={() => { setRefreshing(true); load(); }}
          tintColor={Colors.primary}
        />
      }
    >
      <Text style={styles.heading}>Analytics Overview</Text>

      {/* KPI cards */}
      <View style={styles.kpiGrid}>
        <MetricCard
          label="Total Sales"
          value={`Rs. ${(m?.total_sales || 0).toFixed(0)}`}
          icon="💰"
          color={Colors.accent}
        />
        <MetricCard
          label="Today's Orders"
          value={String(m?.daily_transactions || 0)}
          icon="🧾"
          color={Colors.primary}
        />
        <MetricCard
          label="Low Stock Items"
          value={String(m?.low_stock_alerts || 0)}
          icon="⚠️"
          color={Colors.warning}
        />
        <MetricCard
          label="Active Users"
          value={String(m?.active_users || 0)}
          icon="👥"
          color={Colors.primaryDark}
        />
      </View>

      {/* Sales chart (last 7 days) */}
      <SectionHeader title="Sales — Last 7 Days" />
      <Card style={styles.chartCard}>
        {charts?.sales_by_day.length === 0 ? (
          <Text style={styles.emptyChart}>No sales data yet</Text>
        ) : (
          <View style={styles.barChart}>
            {(charts?.sales_by_day || []).slice().reverse().map((day, i) => {
              const height = Math.max(4, (day.sales / maxSale) * 120);
              return (
                <View key={i} style={styles.barCol}>
                  <Text style={styles.barValue}>
                    {day.sales > 0 ? `${(day.sales / 1000).toFixed(1)}k` : ''}
                  </Text>
                  <View style={[styles.bar, { height, backgroundColor: Colors.primary }]} />
                  <Text style={styles.barLabel}>
                    {new Date(day.date).toLocaleDateString('en', { weekday: 'short' })}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>

      {/* Top products */}
      <SectionHeader title="Top Products" />
      <Card style={styles.topCard}>
        {!charts?.top_products?.length ? (
          <Text style={styles.emptyChart}>No product data yet</Text>
        ) : (
          charts.top_products.map((p, i) => {
            const maxCount = Math.max(...charts.top_products.map((x) => x.count), 1);
            const pct = (p.count / maxCount) * 100;
            const medals = ['🥇', '🥈', '🥉'];
            return (
              <View key={i} style={styles.topRow}>
                <Text style={styles.medal}>{medals[i] || `${i + 1}.`}</Text>
                <View style={styles.topInfo}>
                  <View style={styles.topTextRow}>
                    <Text style={styles.topName} numberOfLines={1}>{p.name}</Text>
                    <Text style={styles.topCount}>{p.count} sold</Text>
                  </View>
                  <View style={styles.progressBg}>
                    <View style={[styles.progressFill, { width: `${pct}%` }]} />
                  </View>
                </View>
              </View>
            );
          })
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 14, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heading: { fontSize: 22, fontWeight: '800', color: Colors.dark, marginBottom: 16 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 10 },
  metricCard: {
    width: '47%', padding: 14, borderLeftWidth: 4,
  },
  metricIcon: { fontSize: 24, marginBottom: 6 },
  metricValue: { fontSize: 22, fontWeight: '800' },
  metricLabel: { fontSize: 12, color: Colors.gray, marginTop: 2 },
  chartCard: { marginBottom: 16 },
  emptyChart: { color: Colors.gray, textAlign: 'center', paddingVertical: 20 },
  barChart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 150 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  barValue: { fontSize: 9, color: Colors.gray, marginBottom: 2 },
  bar: { width: '60%', borderRadius: 4, minHeight: 4 },
  barLabel: { fontSize: 10, color: Colors.gray, marginTop: 4 },
  topCard: { marginBottom: 16 },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 8 },
  medal: { fontSize: 22, width: 28 },
  topInfo: { flex: 1 },
  topTextRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  topName: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.dark },
  topCount: { fontSize: 12, color: Colors.gray },
  progressBg: { height: 6, backgroundColor: Colors.lightGray, borderRadius: 3 },
  progressFill: { height: 6, backgroundColor: Colors.primary, borderRadius: 3 },
});
