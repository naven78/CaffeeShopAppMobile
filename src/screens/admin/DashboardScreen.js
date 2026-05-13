import React, { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, ActivityIndicator,
  TouchableOpacity, Dimensions, RefreshControl,
} from 'react-native';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { Ionicons } from '@expo/vector-icons';
import { getOrders } from '../../api/api';

const { width: SCREEN_W } = Dimensions.get('window');
const CHART_W = SCREEN_W - 48;

const COLORS = ['#6c5ce7', '#00b894', '#fdcb6e', '#e17055', '#0984e3'];

const chartConfig = {
  backgroundColor: '#fff',
  backgroundGradientFrom: '#fff',
  backgroundGradientTo: '#fff',
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(108, 92, 231, ${opacity})`,
  labelColor: () => '#aaa',
  style: { borderRadius: 16 },
  propsForDots: { r: '4', strokeWidth: '2', stroke: '#6c5ce7' },
  propsForBackgroundLines: { strokeDasharray: '', stroke: '#f0f0f0' },
};

const STATUS_COLORS = {
  'Chờ thanh toán': { bg: '#fff3e0', text: '#e67e22', border: '#f6bf7b' },
  'Chờ xác nhận': { bg: '#fff8e1', text: '#f9a825', border: '#fce082' },
  'Hoàn thành':   { bg: '#e8f5e9', text: '#2e7d32', border: '#a5d6a7' },
  'Đã giao':      { bg: '#e8f5e9', text: '#2e7d32', border: '#a5d6a7' },
  'Đang giao':    { bg: '#e3f2fd', text: '#1565c0', border: '#90caf9' },
  'Đang pha chế': { bg: '#f3e5f5', text: '#6a1b9a', border: '#ce93d8' },
  'Đã hủy':       { bg: '#fce4ec', text: '#c62828', border: '#ef9a9a' },
};

export default function DashboardScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const r = await getOrders();
      setOrders(r.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) return (
    <View style={styles.loader}>
      <ActivityIndicator color="#6c5ce7" size="large" />
      <Text style={styles.loaderText}>Đang tải dữ liệu...</Text>
    </View>
  );

  const totalRevenue = orders.reduce((s, o) => s + o.total, 0);
  const today = new Date().toDateString();
  const todayOrders = orders.filter(o => new Date(o.createdAt).toDateString() === today);
  const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
  const pendingOrders = orders.filter(o => o.status === 'Chờ xác nhận').length;

  const last7 = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const label = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    const rev = orders
      .filter(o => new Date(o.createdAt).toDateString() === d.toDateString())
      .reduce((s, o) => s + o.total, 0);
    return { label, value: rev };
  });

  const lineData = {
    labels: last7.map(d => d.label),
    datasets: [{ data: last7.map(d => d.value || 0), color: (op = 1) => `rgba(108,92,231,${op})` }],
  };

  const productSales = {};
  orders.forEach(o => o.items?.forEach(item => {
    productSales[item.productName] = (productSales[item.productName] || 0) + item.quantity;
  }));
  const topProducts = Object.entries(productSales)
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([name, value], i) => ({
      name: name.length > 10 ? name.slice(0, 10) + '…' : name,
      population: value,
      color: COLORS[i % COLORS.length],
      legendFontColor: '#666',
      legendFontSize: 11,
    }));

  const STATS = [
    { label: 'Tổng đơn', value: orders.length, unit: 'đơn', color: '#6c5ce7', bg: '#f0eeff', icon: 'receipt-outline' },
    { label: 'Chờ xử lý', value: pendingOrders, unit: 'đơn', color: '#e17055', bg: '#fff0ed', icon: 'time-outline' },
    { label: 'Hôm nay', value: todayRevenue.toLocaleString('vi-VN'), unit: 'đ', color: '#00b894', bg: '#e6fff9', icon: 'cash-outline' },
    { label: 'Tổng tích lũy', value: totalRevenue.toLocaleString('vi-VN'), unit: 'đ', color: '#0984e3', bg: '#e8f4ff', icon: 'trending-up-outline' },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#6c5ce7" />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.greeting}>Xin chào, Admin</Text>
          <Text style={styles.dateText}>{new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}</Text>
        </View>
      </View>

      {/* Stat Cards - 2x2 grid */}
      <View style={styles.statsGrid}>
        {STATS.map((s, i) => (
          <View key={i} style={[styles.statCard, { backgroundColor: s.bg }]}>
            <Ionicons name={s.icon} size={24} color={s.color} style={styles.statIcon} />
            <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
            <Text style={styles.statUnit}>{s.unit}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Line Chart */}
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>Doanh thu 7 ngày qua</Text>
        <LineChart
          data={lineData}
          width={CHART_W}
          height={180}
          chartConfig={chartConfig}
          bezier
          style={styles.chart}
          withInnerLines={false}
          withOuterLines={false}
          withVerticalLines={false}
          formatYLabel={v => {
            const n = Number(v);
            return n >= 1000000 ? (n / 1000000).toFixed(0) + 'M' : n >= 1000 ? (n / 1000).toFixed(0) + 'K' : String(n);
          }}
        />
      </View>

      {/* Pie Chart */}
      {topProducts.length > 0 && (
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Top sản phẩm bán chạy</Text>
          <PieChart
            data={topProducts}
            width={CHART_W}
            height={180}
            chartConfig={chartConfig}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="8"
            style={styles.chart}
            hasLegend
          />
        </View>
      )}

      {/* Recent Orders */}
      <View style={styles.chartCard}>
        <View style={styles.recentHeader}>
          <Text style={styles.chartTitle}>Đơn hàng gần đây</Text>
          <Text style={styles.recentCount}>{orders.slice(0, 5).length} đơn</Text>
        </View>
        {orders.slice(0, 5).map(o => {
          const sc = STATUS_COLORS[o.status] || { bg: '#f0f0f0', text: '#888', border: '#ddd' };
          return (
            <View key={o.id} style={styles.orderRow}>
              <View style={[styles.orderAvatar, { backgroundColor: sc.bg, borderColor: sc.border }]}>
                <Text style={{ fontSize: 14 }}>#{o.id}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.orderName} numberOfLines={1}>{o.customerName}</Text>
                <Text style={styles.orderDate}>{new Date(o.createdAt).toLocaleDateString('vi-VN')}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.orderTotal}>{o.total.toLocaleString('vi-VN')} đ</Text>
                <View style={[styles.statusBadge, { backgroundColor: sc.bg, borderColor: sc.border }]}>
                  <Text style={[styles.statusText, { color: sc.text }]}>{o.status}</Text>
                </View>
              </View>
            </View>
          );
        })}
        {orders.length === 0 && (
          <Text style={styles.empty}>Chưa có đơn hàng nào</Text>
        )}
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5fa' },
  content: { paddingBottom: 30 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loaderText: { marginTop: 12, color: '#999', fontSize: 14 },

  pageHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 16,
    backgroundColor: '#fff',
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8,
    marginBottom: 16,
  },
  greeting: { fontSize: 20, fontWeight: '900', color: '#2d1f6e' },
  dateText: { color: '#aaa', fontSize: 12, marginTop: 3 },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 10, marginBottom: 16 },
  statCard: {
    width: (SCREEN_W - 44) / 2,
    borderRadius: 18, padding: 16,
    alignItems: 'flex-start',
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6,
  },
  statIcon: { fontSize: 22, marginBottom: 8 },
  statValue: { fontSize: 22, fontWeight: '900', lineHeight: 26 },
  statUnit: { fontSize: 11, color: '#aaa', marginTop: 1 },
  statLabel: { fontSize: 12, color: '#888', marginTop: 6, fontWeight: '600' },

  chartCard: {
    backgroundColor: '#fff', borderRadius: 20, padding: 16,
    marginHorizontal: 12, marginBottom: 14,
    elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8,
  },
  chartTitle: { fontSize: 15, fontWeight: '800', color: '#2c2c2c', marginBottom: 14 },
  chart: { borderRadius: 12, marginLeft: -8 },

  recentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  recentCount: { fontSize: 12, color: '#aaa', fontWeight: '600' },

  orderRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f5f5f5', gap: 12 },
  orderAvatar: { width: 42, height: 42, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  orderName: { fontWeight: '700', color: '#333', fontSize: 14 },
  orderDate: { color: '#bbb', fontSize: 11, marginTop: 2 },
  orderTotal: { fontWeight: '900', color: '#6c5ce7', fontSize: 14, marginBottom: 4 },
  statusBadge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1 },
  statusText: { fontSize: 10, fontWeight: '800' },
  empty: { textAlign: 'center', color: '#ccc', paddingVertical: 24, fontSize: 14 },
});
