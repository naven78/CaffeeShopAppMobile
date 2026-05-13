import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import XLSX from 'xlsx';
import { getOrders, updateOrder } from '../../api/api';

const STATUSES = ['Chờ thanh toán', 'Chờ xác nhận', 'Đã chuẩn bị', 'Đang giao', 'Đã giao', 'Đã hủy'];
const LOCKED_STATUSES = ['Đã giao', 'Đã hủy', 'Hoàn thành'];

export default function OrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [filterStatus, setFilterStatus] = useState('Tất cả');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('Đang giao');

  const load = () => {
    setLoading(true);
    getOrders()
      .then(r => setOrders(r.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const normalizeStatus = status => {
    if (status === 'Hoàn thành') return 'Đã giao';
    return status;
  };

  const isLocked = order => LOCKED_STATUSES.includes(normalizeStatus(order.status));

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return orders.filter(o => {
      const status = normalizeStatus(o.status);
      const matchStatus = filterStatus === 'Tất cả' || status === filterStatus;
      const matchSearch = !q || String(o.id).includes(q) || `${o.customerName} ${o.phone}`.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [filterStatus, orders, searchText]);

  const updateOne = async (id, status) => {
    await updateOrder(id, { status });
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
    setSelectedOrder(prev => prev?.id === id ? { ...prev, status } : prev);
  };

  const handleUpdateStatus = (id, status) => {
    const order = orders.find(o => o.id === id);
    if (order && isLocked(order)) return;
    Alert.alert('Chuyển trạng thái', `Chuyển đơn #${id} sang "${status}"?`, [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xác nhận', onPress: () => updateOne(id, status).catch(() => Alert.alert('Lỗi', 'Cập nhật trạng thái thất bại.')) },
    ]);
  };

  const toggleSelect = order => {
    if (isLocked(order)) {
      Alert.alert('Không thể chọn', 'Đơn đã giao hoặc đã hủy không thể chỉnh sửa hàng loạt.');
      return;
    }
    setSelectedIds(prev => prev.includes(order.id) ? prev.filter(id => id !== order.id) : [...prev, order.id]);
  };

  const selectAllVisible = () => setSelectedIds(filtered.filter(o => !isLocked(o)).map(o => o.id));
  const clearSelection = () => setSelectedIds([]);

  const bulkUpdate = () => {
    const targets = orders.filter(o => selectedIds.includes(o.id) && !isLocked(o));
    if (!targets.length) {
      Alert.alert('Chưa chọn đơn', 'Vui lòng chọn ít nhất một đơn có thể chỉnh sửa.');
      return;
    }
    Alert.alert('Cập nhật nhiều đơn', `Chuyển ${targets.length} đơn sang "${bulkStatus}"?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xác nhận',
        onPress: async () => {
          try {
            await Promise.all(targets.map(o => updateOrder(o.id, { status: bulkStatus })));
            setOrders(prev => prev.map(o => selectedIds.includes(o.id) && !isLocked(o) ? { ...o, status: bulkStatus } : o));
            setSelectedIds([]);
          } catch {
            Alert.alert('Lỗi', 'Không thể cập nhật nhiều đơn.');
          }
        },
      },
    ]);
  };

  const statusColor = status => {
    switch (normalizeStatus(status)) {
      case 'Đã giao': return '#198754';
      case 'Đã hủy': return '#dc3545';
      case 'Chờ thanh toán': return '#e67e22';
      case 'Chờ xác nhận': return '#ffc107';
      case 'Đang giao': return '#0d6efd';
      case 'Đã chuẩn bị': return '#6f42c1';
      default: return '#6c757d';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Quản lý đơn hàng</Text>
          <Text style={styles.subtitle}>{orders.length} đơn hàng trong hệ thống</Text>
        </View>
        <View style={styles.headerBtns}>
          <TouchableOpacity style={styles.refreshBtn} onPress={load}><Text style={styles.refreshText}>Làm mới</Text></TouchableOpacity>
          
        </View>
      </View>

      <View style={styles.filterSection}>
        <TextInput style={styles.searchInput} placeholder="Tìm theo mã, tên KH, SĐT..." value={searchText} onChangeText={setSearchText} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {['Tất cả', ...STATUSES].map(s => (
            <TouchableOpacity key={s} style={[styles.filterChip, filterStatus === s && styles.filterChipActive]} onPress={() => setFilterStatus(s)}>
              <Text style={[styles.filterChipText, filterStatus === s && styles.filterChipTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.bulkBar}>
        <Text style={styles.bulkTitle}>Đã chọn {selectedIds.length} đơn</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bulkRow}>
          <TouchableOpacity style={styles.bulkBtn} onPress={selectAllVisible}><Text style={styles.bulkBtnText}>Chọn tất cả</Text></TouchableOpacity>
          <TouchableOpacity style={styles.bulkBtn} onPress={clearSelection}><Text style={styles.bulkBtnText}>Bỏ chọn</Text></TouchableOpacity>
          {['Đã chuẩn bị', 'Đang giao', 'Đã giao', 'Đã hủy'].map(s => (
            <TouchableOpacity key={s} style={[styles.bulkChip, bulkStatus === s && styles.bulkChipActive]} onPress={() => setBulkStatus(s)}>
              <Text style={[styles.bulkChipText, bulkStatus === s && styles.bulkChipTextActive]}>{s}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={[styles.applyBtn, !selectedIds.length && styles.disabledBtn]} disabled={!selectedIds.length} onPress={bulkUpdate}>
            <Text style={styles.applyBtnText}>Cập nhật</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {loading ? <ActivityIndicator style={{ flex: 1 }} color="#0d6efd" /> : (
        <FlatList
          data={filtered}
          keyExtractor={o => String(o.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item: o }) => {
            const locked = isLocked(o);
            const checked = selectedIds.includes(o.id);
            const color = statusColor(o.status);
            return (
              <View style={[styles.orderCard, checked && styles.orderCardSelected, locked && styles.lockedCard]}>
                <View style={styles.cardHeader}>
                  <TouchableOpacity style={[styles.checkBox, checked && styles.checkBoxActive, locked && styles.checkBoxDisabled]} onPress={() => toggleSelect(o)}>
                    <Text style={styles.checkText}>{checked ? '✓' : ''}</Text>
                  </TouchableOpacity>
                  <Text style={styles.orderId}>#{o.id}</Text>
                  <Text style={styles.orderDate}>{new Date(o.createdAt).toLocaleString('vi-VN')}</Text>
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.customerName}>{o.customerName}</Text>
                  <Text style={styles.customerPhone}>{o.phone}</Text>
                  <Text style={styles.orderTotal}>{Number(o.total || 0).toLocaleString('vi-VN')} đ</Text>
                </View>
                <View style={styles.cardFooter}>
                  <View style={[styles.statusBadge, { backgroundColor: color + '22', borderColor: color }]}>
                    <Text style={[styles.statusText, { color }]}>{normalizeStatus(o.status)}</Text>
                  </View>
                  <View style={styles.actions}>
                    {!locked && <TouchableOpacity style={styles.actionBtn} onPress={() => handleUpdateStatus(o.id, 'Đã giao')}><Text style={styles.actionBtnText}>Đã giao</Text></TouchableOpacity>}
                    <TouchableOpacity style={styles.detailBtn} onPress={() => setSelectedOrder(o)}><Text style={styles.detailBtnText}>Chi tiết</Text></TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={<Text style={styles.emptyText}>Không có đơn hàng phù hợp</Text>}
        />
      )}

      <Modal visible={!!selectedOrder} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Đơn hàng #{selectedOrder?.id}</Text>
              <TouchableOpacity onPress={() => setSelectedOrder(null)} style={styles.closeModalBtn}><Text style={styles.closeModalText}>×</Text></TouchableOpacity>
            </View>
            <ScrollView style={styles.modalBody}>
              <Text style={styles.sectionHeading}>Thông tin khách hàng</Text>
              <Text style={styles.detailText}>Tên: {selectedOrder?.customerName}</Text>
              <Text style={styles.detailText}>SĐT: {selectedOrder?.phone}</Text>
              <Text style={styles.detailText}>Địa chỉ: {selectedOrder?.address || 'Mang đi'}</Text>
              <Text style={[styles.sectionHeading, { marginTop: 20 }]}>Chi tiết món</Text>
              {selectedOrder?.items?.map((it, idx) => (
                <View key={idx} style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>{it.productName}</Text>
                    <Text style={styles.itemOpts}>Đá: {it.ice} | Ngọt: {it.sugar}</Text>
                  </View>
                  <Text style={styles.itemQty}>x{it.quantity}</Text>
                  <Text style={styles.itemPrice}>{Number(it.lineTotal || it.unitPrice * it.quantity).toLocaleString('vi-VN')} đ</Text>
                </View>
              ))}
              {!selectedOrder || isLocked(selectedOrder) ? null : (
                <>
                  <Text style={[styles.sectionHeading, { marginTop: 20 }]}>Cập nhật trạng thái</Text>
                  <View style={styles.statusBtnsRow}>
                    {STATUSES.map(s => (
                      <TouchableOpacity key={s} onPress={() => handleUpdateStatus(selectedOrder.id, s)} style={styles.statusUpdateBtn}>
                        <Text style={styles.statusUpdateText}>{s}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </>
              )}
            </ScrollView>
            <View style={styles.modalFooter}>
              <Text style={styles.totalLabel}>Tổng cộng:</Text>
              <Text style={styles.totalValue}>{Number(selectedOrder?.total || 0).toLocaleString('vi-VN')} đ</Text>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingBottom: 10 },
  title: { fontSize: 18, fontWeight: '900', color: '#2c2c2c' },
  subtitle: { fontSize: 13, color: '#888', marginTop: 4 },
  headerBtns: { flexDirection: 'row', gap: 8 },
  refreshBtn: { backgroundColor: '#fff', paddingHorizontal: 12, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  refreshText: { color: '#0d6efd', fontWeight: '800', fontSize: 12 },
  exportBtn: { backgroundColor: '#198754', paddingHorizontal: 14, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  exportBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  filterSection: { marginBottom: 8 },
  searchInput: { marginHorizontal: 20, marginBottom: 12, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 10, fontSize: 14, borderWidth: 1, borderColor: '#eee' },
  chipRow: { paddingHorizontal: 16, gap: 10, paddingBottom: 12 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee' },
  filterChipActive: { backgroundColor: '#0d6efd', borderColor: '#0d6efd' },
  filterChipText: { fontSize: 13, color: '#555', fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },
  bulkBar: { backgroundColor: '#fff', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#eee', paddingVertical: 10, marginBottom: 8 },
  bulkTitle: { paddingHorizontal: 20, color: '#2c2c2c', fontWeight: '900', marginBottom: 8 },
  bulkRow: { paddingHorizontal: 16, gap: 8 },
  bulkBtn: { backgroundColor: '#f1f3f5', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  bulkBtnText: { color: '#555', fontWeight: '800', fontSize: 12 },
  bulkChip: { borderWidth: 1, borderColor: '#ddd', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  bulkChipActive: { backgroundColor: '#0d6efd', borderColor: '#0d6efd' },
  bulkChipText: { color: '#555', fontWeight: '800', fontSize: 12 },
  bulkChipTextActive: { color: '#fff' },
  applyBtn: { backgroundColor: '#198754', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  applyBtnText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  disabledBtn: { opacity: 0.5 },
  list: { paddingHorizontal: 20, paddingBottom: 40 },
  orderCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 14, elevation: 2 },
  orderCardSelected: { borderWidth: 2, borderColor: '#0d6efd' },
  lockedCard: { opacity: 0.72 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', paddingBottom: 10 },
  checkBox: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: '#ced4da', alignItems: 'center', justifyContent: 'center' },
  checkBoxActive: { backgroundColor: '#0d6efd', borderColor: '#0d6efd' },
  checkBoxDisabled: { backgroundColor: '#eee', borderColor: '#ddd' },
  checkText: { color: '#fff', fontWeight: '900' },
  orderId: { fontWeight: '900', color: '#0d6efd', fontSize: 15 },
  orderDate: { color: '#aaa', fontSize: 12, marginLeft: 'auto' },
  cardBody: { marginBottom: 12 },
  customerName: { fontWeight: '700', fontSize: 15, color: '#2c2c2c', marginBottom: 4 },
  customerPhone: { color: '#555', fontSize: 13, marginBottom: 6 },
  orderTotal: { fontWeight: '900', fontSize: 18, color: '#198754' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1 },
  statusText: { fontSize: 12, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: { backgroundColor: '#198754', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  detailBtn: { backgroundColor: '#f0f0f0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  detailBtnText: { color: '#555', fontWeight: '700', fontSize: 12 },
  emptyText: { textAlign: 'center', color: '#aaa', marginTop: 40 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, height: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#eee' },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#2c2c2c' },
  closeModalBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center' },
  closeModalText: { color: '#555', fontSize: 22, fontWeight: '700' },
  modalBody: { padding: 20 },
  sectionHeading: { fontSize: 15, fontWeight: '900', color: '#2c2c2c', marginBottom: 12, textTransform: 'uppercase' },
  detailText: { fontSize: 14, color: '#555', marginBottom: 6 },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  itemTitle: { fontWeight: '700', color: '#333', fontSize: 14, marginBottom: 4 },
  itemOpts: { fontSize: 12, color: '#888' },
  itemQty: { fontWeight: '800', color: '#333', fontSize: 14, width: 40, textAlign: 'center' },
  itemPrice: { fontWeight: '900', color: '#198754', fontSize: 14, width: 90, textAlign: 'right' },
  statusBtnsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statusUpdateBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fafafa' },
  statusUpdateText: { fontSize: 12, fontWeight: '700', color: '#555' },
  modalFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderTopWidth: 1, borderTopColor: '#eee', backgroundColor: '#fdfdfd' },
  totalLabel: { fontSize: 16, fontWeight: '800', color: '#555' },
  totalValue: { fontSize: 24, fontWeight: '900', color: '#d38c44' },
});
