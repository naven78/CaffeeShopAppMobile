import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl, Alert, Image, Linking, TextInput,
} from 'react-native';
import * as signalR from '@microsoft/signalr';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE_URL, getMyOrders, getServerInfo, SERVER_IP } from '../../api/api';
import { getItem } from '../../utils/storage';

const HUB_URL = API_BASE_URL.replace('/api', '/paymentHub');

const STATUS_CONFIG = {
  'Chờ thanh toán': { color: '#e67e22', bg: '#fef5e7', icon: 'card-outline' },
  'Chờ xác nhận': { color: '#f39c12', bg: '#fef9e7', icon: 'time-outline' },
  'Đang pha chế': { color: '#3498db', bg: '#eaf2f8', icon: 'cafe-outline' },
  'Đang giao': { color: '#8e44ad', bg: '#f4ecf7', icon: 'bicycle-outline' },
  'Hoàn thành': { color: '#27ae60', bg: '#eafaf1', icon: 'checkmark-circle-outline' },
  'Đã hủy': { color: '#e74c3c', bg: '#fdedec', icon: 'close-circle-outline' },
};

const fmt = value => `${Number(value || 0).toLocaleString('vi-VN')} đ`;

export default function OrderHistoryScreen({ navigation, route }) {
  const [username, setUsername] = useState('');
  const [orders, setOrders] = useState([]);
  const [expandedId, setExpandedId] = useState(route?.params?.newOrderId || null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('Tất cả');
  const [search, setSearch] = useState('');
  const [serverIp, setServerIp] = useState(SERVER_IP);
  const connectionRef = useRef(null);
  const pendingQrIds = useMemo(
    () => orders
      .filter(o => o.paymentMethod === 'qr' && o.status === 'Chờ thanh toán')
      .map(o => o.id)
      .sort((a, b) => a - b),
    [orders]
  );
  const pendingQrKey = pendingQrIds.join(',');

  const load = useCallback(async (name = username) => {
    if (!name) return;
    try {
      const res = await getMyOrders(name);
      setOrders(res.data || []);
    } catch (err) {
      Alert.alert('Lỗi', err.response?.data?.message || 'Không thể tải lịch sử đơn hàng.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [username]);

  useEffect(() => {
    getItem('username').then(name => {
      if (!name) {
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        return;
      }
      setUsername(name);
      load(name);
      getServerInfo().then(res => setServerIp(res.data?.ip || SERVER_IP)).catch(() => {});
    });
  }, [load, navigation]);

  useEffect(() => {
    if (route?.params?.newOrderId) {
      setExpandedId(route.params.newOrderId);
    }
  }, [route?.params?.newOrderId]);

  useEffect(() => {
    if (!username) return undefined;

    const conn = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL)
      .withAutomaticReconnect()
      .build();

    let cancelled = false;
    conn.start().then(() => {
      if (cancelled) return;
      conn.invoke('WatchUserOrders', username).catch(() => {});
      conn.on('OrderStatusChanged', data => {
        setOrders(prev => prev.map(order =>
          order.id === data.orderId ? { ...order, status: data.status } : order
        ));
      });
    }).catch(error => {
      if (!cancelled) console.error(error);
    });

    return () => {
      cancelled = true;
      if (conn.state !== signalR.HubConnectionState.Disconnected) {
        conn.stop().catch(() => {});
      }
    };
  }, [username]);

  useEffect(() => {
    if (pendingQrIds.length === 0) return undefined;

    const conn = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL)
      .withAutomaticReconnect()
      .build();

    let cancelled = false;
    conn.start().then(() => {
      if (cancelled) return;
      pendingQrIds.forEach(id => conn.invoke('WatchOrder', id));
      conn.on('PaymentConfirmed', data => {
        setOrders(prev => prev.map(order =>
          order.id === data.orderId ? { ...order, status: data.status } : order
        ));
      });
    }).catch(error => {
      if (!cancelled) console.error(error);
    });

    connectionRef.current = conn;
    return () => {
      cancelled = true;
      if (conn.state !== signalR.HubConnectionState.Disconnected) {
        conn.stop().catch(() => {});
      }
    };
  }, [pendingQrKey]);

  const stats = useMemo(() => {
    const validOrders = orders.filter(o => o.status !== 'Đã hủy');
    return {
      total: orders.length,
      spent: validOrders.reduce((sum, order) => sum + Number(order.finalTotal || order.total || 0), 0),
    };
  }, [orders]);

  const statusTabs = useMemo(() => ['Tất cả', 'Chờ thanh toán', 'Chờ xác nhận', 'Đang pha chế', 'Đang giao', 'Hoàn thành', 'Đã hủy'], []);
  const visibleOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter(order => {
      const matchStatus = statusFilter === 'Tất cả' || order.status === statusFilter;
      const matchSearch = !q || String(order.id).includes(q) || `${order.customerName} ${order.phone}`.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, search, statusFilter]);

  const getConfirmUrl = (orderId) => `http://${serverIp || SERVER_IP}:5230/confirm-payment/${orderId}`;

  const renderStatus = (status) => {
    const cfg = STATUS_CONFIG[status] || { color: '#777', bg: '#f2f2f2', icon: 'help-circle-outline' };
    return (
      <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
        <Ionicons name={cfg.icon} size={14} color={cfg.color} />
        <Text style={[styles.statusText, { color: cfg.color }]}>{status}</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#d38c44" />
        <Text style={styles.loaderText}>Đang tải lịch sử đơn hàng...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#d38c44" />
      }
    >
      <View style={styles.header}>
        <Text style={styles.kicker}>LỊCH SỬ MUA HÀNG</Text>
        <Text style={styles.title}>Đơn hàng của bạn</Text>
      </View>

      {route?.params?.newOrderId ? (
        <View style={styles.successBox}>
          <Ionicons name="checkmark-circle" size={20} color="#155724" />
          <Text style={styles.successText}>Đặt hàng thành công. Mã đơn #{route.params.newOrderId}</Text>
        </View>
      ) : null}

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>Tổng đơn</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: '#27ae60' }]}>{fmt(stats.spent)}</Text>
          <Text style={styles.statLabel}>Tổng chi tiêu</Text>
        </View>
      </View>

      <View style={styles.filterCard}>
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm theo mã đơn, tên, số điện thoại..."
          value={search}
          onChangeText={setSearch}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
          {statusTabs.map(tab => (
            <TouchableOpacity
              key={tab}
              style={[styles.filterTab, statusFilter === tab && styles.filterTabActive]}
              onPress={() => setStatusFilter(tab)}
            >
              <Text style={[styles.filterTabText, statusFilter === tab && styles.filterTabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {visibleOrders.map(order => {
        const expanded = expandedId === order.id;
        const isQrPending = order.paymentMethod === 'qr' && order.status === 'Chờ thanh toán';

        return (
          <View key={order.id} style={styles.orderCard}>
            <TouchableOpacity style={styles.orderTop} onPress={() => setExpandedId(expanded ? null : order.id)} activeOpacity={0.75}>
              <View style={{ flex: 1 }}>
                <View style={styles.orderTitleRow}>
                  <Text style={styles.orderId}>Đơn #{order.id}</Text>
                  {renderStatus(order.status)}
                </View>
                <Text style={styles.orderMeta}>
                  {new Date(order.createdAt).toLocaleString('vi-VN')} · {order.customerName} · {order.phone}
                </Text>
              </View>
              <View style={styles.amountBlock}>
                <Text style={styles.amount}>{fmt(order.finalTotal || order.total)}</Text>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color="#aaa" />
              </View>
            </TouchableOpacity>

            {isQrPending && (
              <View style={styles.paymentBox}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.paymentTitle}>Đơn đang chờ thanh toán QR</Text>
                  <Text style={styles.paymentHint}>Quét mã hoặc mở link để vào giao diện xác nhận thanh toán của web app.</Text>
                </View>
                <Image
                  style={styles.miniQr}
                  source={{ uri: `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(getConfirmUrl(order.id))}` }}
                />
                <TouchableOpacity style={styles.payBtn} onPress={() => Linking.openURL(getConfirmUrl(order.id))}>
                  <Text style={styles.payBtnText}>Mở link</Text>
                </TouchableOpacity>
              </View>
            )}

            {expanded && (
              <View style={styles.detailBox}>
                {order.address ? <Text style={styles.detailLine}>Địa chỉ: {order.address}</Text> : null}
                {order.note ? <Text style={styles.detailLine}>Ghi chú: {order.note}</Text> : null}
                {order.promoCode ? <Text style={styles.discountLine}>Mã giảm giá: {order.promoCode} (-{fmt(order.discount)})</Text> : null}
                {order.loyaltyPointsUsed > 0 ? (
                  <Text style={styles.discountLine}>Điểm đã dùng: {order.loyaltyPointsUsed} điểm</Text>
                ) : null}

                {(order.items || []).map(item => (
                  <View key={item.id || `${order.id}-${item.productId}`} style={styles.itemRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName}>{item.productName}</Text>
                      <Text style={styles.itemOptions}>
                        Đá: {item.ice} · Ngọt: {item.sugar}
                        {item.toppingsLabel && item.toppingsLabel !== 'Không có' ? ` · ${item.toppingsLabel}` : ''}
                      </Text>
                      {item.note ? <Text style={styles.itemNote}>Ghi chú món: {item.note}</Text> : null}
                    </View>
                    <Text style={styles.itemQty}>x{item.quantity}</Text>
                    <Text style={styles.itemPrice}>{fmt(item.lineTotal || item.unitPrice * item.quantity)}</Text>
                  </View>
                ))}

                <View style={styles.totalRows}>
                  <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>Tạm tính</Text>
                    <Text style={styles.totalText}>{fmt(order.total)}</Text>
                  </View>
                  {order.discount > 0 ? (
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>Giảm giá</Text>
                      <Text style={styles.discountText}>-{fmt(order.discount)}</Text>
                    </View>
                  ) : null}
                  <View style={styles.totalRow}>
                    <Text style={styles.grandLabel}>Thanh toán</Text>
                    <Text style={styles.grandTotal}>{fmt(order.finalTotal || order.total - order.discount)}</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        );
      })}

      {visibleOrders.length === 0 && (
        <View style={styles.emptyBox}>
          <Ionicons name="receipt-outline" size={54} color="#d8c5b5" />
          <Text style={styles.emptyTitle}>Bạn chưa có đơn hàng nào</Text>
          <Text style={styles.emptyHint}>Các đơn sau khi đặt sẽ xuất hiện tại đây.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fdf9f5' },
  content: { padding: 16, paddingBottom: 48 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fdf9f5' },
  loaderText: { marginTop: 10, color: '#8a7968', fontWeight: '600' },
  header: { alignItems: 'center', paddingVertical: 20 },
  kicker: { color: '#d38c44', fontSize: 12, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: '#2d1f14', fontSize: 24, fontWeight: '900', marginTop: 5 },
  successBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#d4edda', borderColor: '#c3e6cb', borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 14 },
  successText: { color: '#155724', fontWeight: '800', flex: 1 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 16, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  statValue: { fontSize: 18, color: '#3498db', fontWeight: '900' },
  statLabel: { color: '#8a7968', fontSize: 12, fontWeight: '700', marginTop: 4 },
  filterCard: { backgroundColor: '#fff', borderRadius: 18, padding: 12, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  searchInput: { height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: '#ecddd0', backgroundColor: '#f8f6f3', paddingHorizontal: 14, color: '#2d1f14', marginBottom: 10 },
  tabsRow: { gap: 8 },
  filterTab: { borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#f5f0eb', borderWidth: 1, borderColor: '#efe3d8' },
  filterTabActive: { backgroundColor: '#d38c44', borderColor: '#d38c44' },
  filterTabText: { color: '#6d5a48', fontSize: 12, fontWeight: '800' },
  filterTabTextActive: { color: '#fff' },
  orderCard: { backgroundColor: '#fff', borderRadius: 18, marginBottom: 14, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  orderTop: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  orderTitleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 6 },
  orderId: { color: '#2d1f14', fontSize: 16, fontWeight: '900' },
  orderMeta: { color: '#8a7968', fontSize: 12, lineHeight: 17 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '800' },
  amountBlock: { alignItems: 'flex-end', gap: 5 },
  amount: { color: '#27ae60', fontSize: 15, fontWeight: '900' },
  paymentBox: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff8e7', borderTopWidth: 1, borderTopColor: '#f7e0b5', padding: 14 },
  paymentTitle: { color: '#2d1f14', fontWeight: '900', marginBottom: 3 },
  paymentHint: { color: '#8a7968', fontSize: 12, lineHeight: 17 },
  payBtn: { backgroundColor: '#d38c44', borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10, minWidth: 112, alignItems: 'center' },
  payBtnText: { color: '#fff', fontSize: 12, fontWeight: '900' },
  miniQr: { width: 92, height: 92, borderRadius: 8, borderWidth: 1, borderColor: '#f0e8e0' },
  disabledBtn: { opacity: 0.65 },
  detailBox: { borderTopWidth: 1, borderTopColor: '#f0e8e0', backgroundColor: '#fdfcfb', padding: 16 },
  detailLine: { color: '#6d5a48', fontSize: 13, marginBottom: 6 },
  discountLine: { color: '#27ae60', fontSize: 13, fontWeight: '800', marginBottom: 6 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#f3ece5' },
  itemName: { color: '#2d1f14', fontWeight: '800', fontSize: 14 },
  itemOptions: { color: '#8a7968', fontSize: 12, marginTop: 3 },
  itemNote: { color: '#c07a35', fontSize: 12, marginTop: 3 },
  itemQty: { width: 34, textAlign: 'center', color: '#2d1f14', fontWeight: '800' },
  itemPrice: { width: 84, textAlign: 'right', color: '#27ae60', fontWeight: '900', fontSize: 13 },
  totalRows: { marginTop: 12, borderTopWidth: 1, borderTopColor: '#f0e8e0', paddingTop: 10, gap: 6 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: '#8a7968', fontSize: 13 },
  totalText: { color: '#6d5a48', fontWeight: '700' },
  discountText: { color: '#27ae60', fontWeight: '800' },
  grandLabel: { color: '#2d1f14', fontWeight: '900', fontSize: 15 },
  grandTotal: { color: '#d38c44', fontWeight: '900', fontSize: 18 },
  emptyBox: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { marginTop: 12, color: '#2d1f14', fontSize: 16, fontWeight: '900' },
  emptyHint: { marginTop: 4, color: '#8a7968', fontSize: 13 },
});
